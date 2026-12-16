import json
import time
import torch
import torch.nn as nn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="BhashaFlow AI — Hinglish Copilot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

EOS_IDX = 4

HINDI_LEXICON = {
    "kal", "ki", "ka", "ke", "hai", "hain", "ho", "aaj", "thoda", "jaunga",
    "jayega", "bahut", "zyada", "shaam", "ko", "milte", "main", "tujhe",
    "aapko", "tak", "karke", "batata", "hoon", "bhej", "deta", "dunga",
    "khatam", "karte", "bhai", "yaar", "dijiye", "kar", "diya", "sakta",
    "lijiye", "hum", "isse", "mein", "karenge", "karta", "karna", "zaroori",
    "se", "pehle", "abhi", "thodi", "der", "nahi", "rahi", "chalo", "peene",
    "chalte", "koi", "mat", "le", "sab", "tune", "naya", "kiya", "kya",
    "mast", "kripya", "apni", "taaki", "sake", "humne", "liya", "agar",
    "chahiye", "toh", "bilkul", "nikalne"
}


class HinglishBiGRU(nn.Module):
    def __init__(self, vocab_size: int, embed_dim: int = 64, hidden_dim: int = 128):
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
        self.bigru = nn.GRU(
            embed_dim,
            hidden_dim,
            num_layers=2,
            batch_first=True,
            bidirectional=True,
            dropout=0.15,
        )
        self.fc = nn.Linear(hidden_dim * 2, vocab_size)

    def forward(self, x):
        embedded = self.embedding(x)
        gru_out, _ = self.bigru(embedded)
        return self.fc(gru_out[:, -1, :])


with open("saved_models/vocab.json", "r", encoding="utf-8") as f:
    vocab_data = json.load(f)
    word_to_idx = vocab_data["word_to_idx"]
    idx_to_word = {int(k): v for k, v in vocab_data["idx_to_word"].items()}

checkpoint = torch.load("saved_models/hinglish_bigru.pth", map_location="cpu", weights_only=True)
MAX_SEQ_LEN = checkpoint["max_seq_len"]
model = HinglishBiGRU(vocab_size=checkpoint["vocab_size"])
model.load_state_dict(checkpoint["model_state"])
model.eval()


class PredictRequest(BaseModel):
    tone: str  # "CASUAL" or "PROFESSIONAL"
    text: str


def lookup_token_id(token: str) -> int:
    if token in word_to_idx:
        return word_to_idx[token]
    clean_tok = token.strip(".,!?;:")
    for w, idx in word_to_idx.items():
        if w.lower() == token.lower() or w.strip(".,!?;:").lower() == clean_tok.lower():
            return idx
    return 1  # <UNK>


def get_next_word_probs(token_ids: list[int]):
    context = token_ids[-MAX_SEQ_LEN:]
    padded = [0] * (MAX_SEQ_LEN - len(context)) + context
    x = torch.tensor([padded], dtype=torch.long)
    with torch.no_grad():
        logits = model(x)[0]
        logits[0:4] = -1e9  # Mask <PAD>, <UNK>, <TONE_CASUAL>, <TONE_PROFESSIONAL>
        probs = torch.softmax(logits, dim=-1)
    return probs


def compute_code_mix_stats(text: str):
    words = [w.strip(".,!?;:").lower() for w in text.strip().split() if w.strip(".,!?;:")]
    if not words:
        return {"word_count": 0, "hindi_pct": 0, "english_pct": 0}
    hindi_count = sum(1 for w in words if w in HINDI_LEXICON)
    hindi_pct = round((hindi_count / len(words)) * 100)
    return {
        "word_count": len(words),
        "hindi_pct": hindi_pct,
        "english_pct": 100 - hindi_pct,
    }


@app.post("/api/predict")
def predict_hinglish(req: PredictRequest):
    start_time = time.perf_counter()

    tone = req.tone.upper()
    tone_token = "<TONE_CASUAL>" if tone == "CASUAL" else "<TONE_PROFESSIONAL>"
    tone_id = word_to_idx[tone_token]

    raw_text = req.text
    # Focus on current sentence after last sentence-ending punctuation
    last_sentence = raw_text.split("\n")[-1]
    for sep in [". ", "? ", "! "]:
        if sep in last_sentence:
            last_sentence = last_sentence.split(sep)[-1]

    ends_with_space = raw_text.endswith(" ") or raw_text.endswith("\n") or len(last_sentence) == 0
    tokens = last_sentence.strip().split() if last_sentence.strip() else []

    partial_prefix = ""
    if not ends_with_space and tokens:
        partial_prefix = tokens[-1]
        context_tokens = tokens[:-1]
    else:
        context_tokens = tokens

    token_ids = [tone_id] + [lookup_token_id(t) for t in context_tokens]
    probs = get_next_word_probs(token_ids)

    # Rank candidate words (index >= 5)
    candidates = []
    for idx in range(5, len(idx_to_word)):
        word = idx_to_word[idx]
        if partial_prefix and not word.lower().startswith(partial_prefix.lower()):
            continue
        candidates.append((word, float(probs[idx]) * 100))

    candidates.sort(key=lambda x: x[1], reverse=True)
    top_3 = [{"word": w, "probability": round(p, 1)} for w, p in candidates[:3]]

    # 3-word lookahead ghost text (stops cleanly at <EOS>)
    ghost_parts = []
    sim_ids = list(token_ids)
    top_idx = int(torch.argmax(probs).item())
    finished = (not partial_prefix) and (len(context_tokens) > 0) and (top_idx == EOS_IDX)

    if top_3 and not finished:
        first_word = top_3[0]["word"]
        if partial_prefix:
            ghost_parts.append(first_word[len(partial_prefix):])
        else:
            prefix_space = "" if ends_with_space else " "
            ghost_parts.append(prefix_space + first_word)

        sim_ids.append(lookup_token_id(first_word))

        for _ in range(2):
            next_probs = get_next_word_probs(sim_ids)
            next_idx = int(torch.argmax(next_probs).item())
            if next_idx == EOS_IDX:
                break
            next_word = idx_to_word[next_idx]
            ghost_parts.append(" " + next_word)
            sim_ids.append(next_idx)

    latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
    stats = compute_code_mix_stats(raw_text)

    return {
        "tone": tone,
        "tone_token": tone_token,
        "top_predictions": top_3,
        "ghost_text": "".join(ghost_parts),
        "latency_ms": latency_ms,
        "stats": stats,
    }