from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import torch
import os
import re
from sklearn.metrics.pairwise import cosine_similarity
from transformers import AutoModel, AutoTokenizer
from pythainlp.tokenize import word_tokenize
from pythainlp.corpus import thai_stopwords

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend connection

# =====================================================
# 1. โหลด Data (ใช้ Relative Path ดึงไฟล์ในโฟลเดอร์เดียวกัน)
# =====================================================
current_dir = os.path.dirname(os.path.abspath(__file__))
file_path = os.path.join(current_dir, "data.xlsx")
df = pd.read_excel(file_path)

# จัดการคอลัมน์ COURSE_ID ให้เป็น String และลบช่องว่าง
df["COURSE_ID"] = df["COURSE_ID"].astype(str).str.strip()

# Set Index ให้เข้าถึงง่าย
df = df.set_index("COURSE_ID").reset_index()

# =====================================================
# 2. โหลดโมเดล BERT
# =====================================================
bert_tokenizer = AutoTokenizer.from_pretrained("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")
bert_model = AutoModel.from_pretrained("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")

def encode_bert(text):
    inputs = bert_tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=512)
    with torch.no_grad():
        outputs = bert_model(**inputs)
    return outputs.last_hidden_state.mean(dim=1).detach().numpy()[0]

def get_contextual_word_embeddings(text, words, tokenizer, model):
    if not text or not words:
        return {}
    try:
        inputs = tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=512, return_offsets_mapping=True)
        offsets = inputs.pop("offset_mapping")[0].numpy()
    except Exception as e:
        return {w: np.zeros(model.config.hidden_size) for w in words}
    
    with torch.no_grad():
        outputs = model(**inputs)
    token_embs = outputs.last_hidden_state[0].detach().numpy()
    word_embs = {}
    search_start = 0
    
    for word in words:
        if word == "-":
            continue
        start_char = text.find(word, search_start)
        if start_char == -1:
            start_char = text.find(word)
            if start_char == -1:
                word_embs[word] = np.zeros(token_embs.shape[1])
                continue
        end_char = start_char + len(word)
        search_start = end_char
        matched_embs = [token_embs[i] for i, (tok_start, tok_end) in enumerate(offsets) if tok_start != tok_end and tok_start < end_char and tok_end > start_char]
        word_embs[word] = np.mean(matched_embs, axis=0) if matched_embs else np.zeros(token_embs.shape[1])
    return word_embs

# =====================================================
# 3. เตรียม Vector Database พร้อมระบบ Caching (เพื่อความรวดเร็วในการเปิดเซิร์ฟเวอร์)
# =====================================================
MODELS = {}

def get_vectors_from_dataframe(df, text_col, cache_file):
    if os.path.exists(cache_file):
        print(f"กำลังโหลดเวกเตอร์จาก Cache: {os.path.basename(cache_file)}...")
        try:
            return np.load(cache_file)
        except Exception as e:
            print(f"โหลด Cache ล้มเหลว ({e}), จะทำการประมวลผลใหม่...")
            
    print(f"กำลังประมวลผลเวกเตอร์สำหรับ {text_col} (1,919 รายการ, รันครั้งแรกใช้เวลาประมาณ 3-5 นาที)...")
    vectors = []
    for text in df[text_col]:
        vec = encode_bert(str(text))
        vectors.append(vec)
    vectors_arr = np.array(vectors)
    
    # บันทึก cache
    try:
        os.makedirs(os.path.dirname(cache_file), exist_ok=True)
        np.save(cache_file, vectors_arr)
        print(f"บันทึกเวกเตอร์ลง Cache สำเร็จ: {os.path.basename(cache_file)}")
    except Exception as e:
        print(f"ไม่สามารถบันทึก Cache ได้: {e}")
        
    return vectors_arr

cache_dir = os.path.join(current_dir, "cache")

th_cache = os.path.join(cache_dir, "th_vectors.npy")
th_vectors = get_vectors_from_dataframe(df, text_col="DESCRIP_MT_CLEANEDS", cache_file=th_cache)
MODELS['th'] = {
    'bert_vectors': th_vectors,
    'search_col': 'DESCRIP_MT_CLEANEDS', 
    'display_col': 'DESCRIP_T'
}

en_cache = os.path.join(cache_dir, "en_vectors.npy")
en_vectors = get_vectors_from_dataframe(df, text_col="DESCRIP_ME", cache_file=en_cache)
MODELS['en'] = {
    'bert_vectors': en_vectors,
    'search_col': 'DESCRIP_ME',
    'display_col': 'DESCRIP_E'
}
print("โหลดหรือสร้างเวกเตอร์ฐานข้อมูลเสร็จสมบูรณ์!")

# =====================================================
# Core Logic
# =====================================================
def calculate_similarity(target_vector, all_vectors, exclude_id=None):
    if all_vectors is None or len(all_vectors) == 0:
        return pd.DataFrame()
    target_vector = target_vector.reshape(1, -1)
    if target_vector.shape[1] != all_vectors.shape[1]:
        return pd.DataFrame()
    
    sims = cosine_similarity(target_vector, all_vectors)[0]
    temp_df = df.copy()
    temp_df["similarity"] = sims
    if exclude_id:
        temp_df = temp_df[temp_df["COURSE_ID"] != exclude_id]
    return temp_df.sort_values(by="similarity", ascending=False).head(5).copy()

def prepare_course_embeddings(results_df, search_col, tokenizer, model):
    course_embs_dict = {}
    for idx, row in results_df.iterrows():
        cid = row['COURSE_ID']
        text = str(row[search_col])
        words = text.split()
        embs = get_contextual_word_embeddings(text, words, tokenizer, model)
        course_embs_dict[cid] = {'words': words, 'embs': embs}
    return course_embs_dict

def build_matrix(query_words, query_word_embs, results_df, course_embs_dict, threshold=0.8):
    if not query_words or results_df.empty:
        return results_df, []
    def cos(v1, v2):
        norm = np.linalg.norm(v1) * np.linalg.norm(v2)
        if norm == 0:
            return 0.0
        return float(np.dot(v1, v2) / norm)
        
    matrix_rows = []
    overlap_scores = []
    for idx, row in results_df.iterrows():
        cid = row['COURSE_ID']
        target_data = course_embs_dict.get(cid, {'words': [], 'embs': {}})
        matched_words, match_count, used_target_indices = [], 0, set()
        
        for wq in query_words:
            best_match, best_sim, best_t_idx = "-", -1, -1
            vq = query_word_embs.get(wq, np.zeros(1))
            is_vq_zero = (np.sum(np.abs(vq)) == 0)
            
            for t_idx, wt in enumerate(target_data['words']):
                if t_idx in used_target_indices:
                    continue
                vt = target_data['embs'].get(wt, np.zeros(1))
                is_vt_zero = (np.sum(np.abs(vt)) == 0)
                if is_vq_zero or is_vt_zero or vq.shape != vt.shape:
                    continue
                
                sim = cos(vq, vt)
                if sim >= threshold and sim > best_sim:
                    best_sim, best_match, best_t_idx = sim, wt, t_idx
                    
            matched_words.append(best_match)
            if best_match != "-":
                match_count += 1
                used_target_indices.add(best_t_idx)
            
        overlap_pct = (match_count / len(query_words)) * 100 if query_words else 0
        overlap_scores.append(overlap_pct)
        matrix_rows.append({'course_id': cid, 'matched_words': matched_words, 'overlap': overlap_pct})
        
    results_df['overlap_pct'] = overlap_scores
    return results_df, matrix_rows

# =====================================================
# API Routes
# =====================================================
@app.route("/api/search-course", methods=["POST"])
def search_course():
    try:
        data = request.get_json() or {}
        lang = data.get("lang", "th")
        query = data.get("query", "").strip()
        if not query or len(query) < 1:
            return jsonify({"results": []})
        
        name_col = "NAME_T" if lang == "th" else "NAME_E"
        matched_by_id = df[df["COURSE_ID"].astype(str).str.contains(query, case=False, na=False)]
        matched_by_name = df[df[name_col].astype(str).str.contains(query, case=False, na=False)]
        matched = pd.concat([matched_by_id, matched_by_name]).drop_duplicates(subset=['COURSE_ID'])
        
        results = []
        for idx, row in matched.iterrows():
            course_name = row[name_col]
            if len(str(course_name)) > 60:
                course_name = str(course_name)[:57] + "..."
            results.append({
                "course_id": str(row["COURSE_ID"]), 
                "course_name": course_name, 
                "name_full": f"{row['COURSE_ID']} - {course_name}"
            })
        return jsonify({"results": results[:15]})
    except Exception as e:
        return jsonify({"results": [], "error": str(e)}), 500

@app.route("/api/recommend", methods=["POST"])
def recommend_courses():
    try:
        data = request.get_json() or {}
        lang = data.get("lang", "th")
        config = MODELS.get(lang, MODELS['th'])
        
        search_col = config['search_col']
        display_col = config['display_col']
        name_col = "NAME_T" if lang == "th" else "NAME_E"
        
        input_course_code = data.get("courseCode", "").strip()
        input_course_name = data.get("courseName", "").strip()
        input_user_desc = data.get("userDesc", "").strip()
        
        target_bert = exclude_id = None
        query_text_search = query_text_display = display_course_name = ""

        # ค้นหาจากรหัสวิชา
        if input_course_code and input_course_code in df["COURSE_ID"].values:
            idx = df[df["COURSE_ID"] == input_course_code].index[0]
            target_bert = config['bert_vectors'][idx]
            exclude_id = input_course_code
            query_text_search, query_text_display = df.loc[idx, search_col], df.loc[idx, display_col]
            display_course_name = str(df.loc[idx, name_col])
        
        # ค้นหาจากชื่อวิชา
        elif input_course_name and not input_course_code:
            matched_df = df[df[name_col].astype(str).str.contains(input_course_name, case=False, na=False)]
            if not matched_df.empty:
                idx = matched_df.index[0]
                input_course_code = str(df.loc[idx, "COURSE_ID"])
                target_bert = config['bert_vectors'][idx]
                exclude_id = input_course_code
                query_text_search, query_text_display = df.loc[idx, search_col], df.loc[idx, display_col]
                display_course_name = str(df.loc[idx, name_col])

        # ค้นหาจากคำอธิบาย
        elif input_user_desc:
            query_text_display = input_user_desc
            if lang == "th":
                sw = frozenset(thai_stopwords())
                tokens_raw = word_tokenize(input_user_desc, engine="newmm")
                processed_text = ""
                for word in tokens_raw:
                    if word in sw or word.strip() == "":
                        processed_text += " "
                    else:
                        processed_text += word
                query_text_search = re.sub(r'\s+', ' ', processed_text).strip()
            else:
                query_text_search = input_user_desc
                
            target_bert = encode_bert(query_text_search)
            
        r_bert = pd.DataFrame()
        matrix_bert = []
        matrix_columns = []

        if target_bert is not None:
            matrix_columns = str(query_text_search).split()
            
            # 1. หารายวิชาคล้ายคลึง (Top 5) จาก BERT
            r_bert_raw = calculate_similarity(target_bert, config['bert_vectors'], exclude_id)
            
            # 2. ทำ Contextual Embedding ประโยคต้นทาง และประโยคผลลัพธ์
            bert_query_embs = get_contextual_word_embeddings(query_text_search, matrix_columns, bert_tokenizer, bert_model)
            bert_course_embs = prepare_course_embeddings(r_bert_raw, search_col, bert_tokenizer, bert_model)
            
            # 3. สร้างตาราง Matrix
            r_bert, matrix_bert = build_matrix(matrix_columns, bert_query_embs, r_bert_raw, bert_course_embs, threshold=0.8)

            # 🟢 4. จัดเรียงอันดับ Top 5 ใหม่ตามค่า Overlap (Re-ranking)
            if not r_bert.empty:
                r_bert = r_bert.sort_values(by=['overlap_pct', 'similarity'], ascending=[False, False])
                ordered_cids = r_bert['COURSE_ID'].tolist()
                matrix_bert = sorted(matrix_bert, key=lambda d: ordered_cids.index(d['course_id']))

        # แปลงข้อมูลผลลัพธ์เป็น JSON-serializable list
        results_list = []
        if not r_bert.empty:
            for _, row in r_bert.iterrows():
                results_list.append({
                    "course_id": str(row["COURSE_ID"]),
                    "course_name": str(row.get(name_col, "")),
                    "similarity": float(row["similarity"]),
                    "overlap_pct": float(row["overlap_pct"]),
                    "description": str(row.get(display_col, ""))
                })

        # แปลงข้อมูลตาราง Matrix เป็น JSON-serializable list
        matrix_list = []
        for row in matrix_bert:
            matrix_list.append({
                "course_id": str(row["course_id"]),
                "matched_words": [str(w) for w in row["matched_words"]],
                "overlap": float(row["overlap"])
            })

        return jsonify({
            "course_code": input_course_code,
            "course_name": display_course_name,
            "user_desc": input_user_desc,
            "query_text_raw": query_text_display,
            "query_tokens": matrix_columns,
            "results": results_list,
            "matrix": matrix_list
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)