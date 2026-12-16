# BhashaFlow AI — Hinglish & Code-Mixed Smart Typing Assistant

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-2.x-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

**BhashaFlow AI** is a real-time, context-aware Hinglish (Romanized Hindi-English code-mixed) writing assistant built inside a distraction-free, Notion/Grammarly-inspired smart editor.

Standard smartphone and desktop keyboards treat Hindi and English dictionaries separately, often mangling everyday Indian code-mixed phrases like *"Kal ki meeting ka..."* or *"Aaj thoda..."*. BhashaFlow solves this using a **Tone-Conditioned 2-Layer Bidirectional GRU (BiGRU)** that dynamically adapts completions between **Casual (WhatsApp/Slack)** and **Professional (Email)** registers while rendering inline ghost text (`Tab` to accept) and live softmax probability telemetry.

---

## Key Features

* **Real-Time Tone Switcher (`Casual` vs. `Professional`):** Toggle seamlessly between informal chat phrasing (`<TONE_CASUAL>`) and formal workplace communication (`<TONE_PROFESSIONAL>`) on the exact same Hinglish starter prompt.
* **Tone-Conditioned Bidirectional GRU (`HinglishBiGRU`):** A lightweight 2-layer PyTorch BiGRU trained on parallel Hinglish sequences with special control tokens (`<TONE_CASUAL>`, `<TONE_PROFESSIONAL>`, `<EOS>`) for sub-15 ms inference.
* **Inline Ghost-Text Autocomplete (`Tab` to Accept):** Multi-word lookahead suggestions rendered directly inside the writing canvas via a dual-layer mirrored text overlay, with clean termination at `<EOS>`.
* **Live Top-3 Next Word Probabilities (%):** Real-time sidebar probability bars displaying the top three candidate words and their softmax confidence scores on every keystroke.
* **Code-Mix Ratio Analyzer:** Live lexicon-based analyzer tracking total word count alongside the percentage split between Romanized Hindi and English tokens in the active draft.
* **Distraction-Free Smart Canvas:** Clean document editor with editable page titles, one-click starter prompts, quick suggestion chips, and clipboard copy support.

---

## System Architecture

```mermaid
flowchart LR
    A[Smart Editor UI + Tone Switcher] -->|Active Tone + Current Draft| B[FastAPI Inference Server]
    B --> C{Tone Router}
    C -->|Casual Selected| D[Inject TONE_CASUAL]
    C -->|Professional Selected| E[Inject TONE_PROFESSIONAL]
    D --> F[2-Layer PyTorch BiGRU]
    E --> F
    F -->|Top-3 Softmax + 3-Word Lookahead| G[Code-Mix Lexicon Analyzer]
    G -->|Ghost Text + Probabilities + Stats JSON| A
```

### How It Works Under the Hood
1. **Control-Token Conditioning:** The vocabulary reserves indices `0–4` for `<PAD>`, `<UNK>`, `<TONE_CASUAL>`, `<TONE_PROFESSIONAL>`, and `<EOS>`. Prepending the active tone token at index `0` steers the BiGRU hidden states toward either colloquial expressions (`bro`, `yaar`, `scene`) or formal business vocabulary (`agenda`, `kripya`, `bandwidth`).
2. **Sentence-Scoped Context Window:** When composing multi-sentence drafts, the backend isolates the active trailing clause after sentence boundaries (`.`, `?`, `!`) and pads sequences to `MAX_SEQ_LEN = 14`.
3. **Prefix-Aware Filtering & `<EOS>` Pruning:** Partial words are matched case-insensitively against candidate tokens, and the 3-step greedy lookahead halts immediately if `<EOS>` is predicted.
4. **Code-Mix Ratio Calculation:** Each token in the editor is evaluated against a curated Romanized Hindi lexicon to compute real-time Hindi vs. English usage percentages.

---

## Project Structure

```text
bhashaflow-ai/
├── backend/
│   ├── data/
│   │   └── hinglish_corpus.json     # Parallel Casual & Professional Hinglish training corpus
│   ├── saved_models/                # Generated automatically after running train.py
│   │   ├── hinglish_bigru.pth       # Trained PyTorch BiGRU weights & sequence config
│   │   └── vocab.json               # Token-to-index and index-to-token mappings
│   ├── main.py                      # FastAPI server, BiGRU inference & Code-Mix analyzer
│   ├── requirements.txt             # Python dependencies
│   └── train.py                     # Sequence preprocessing & PyTorch BiGRU training script
├── frontend/
│   ├── src/
│   │   ├── App.jsx                  # Smart Editor UI, Tone Switcher & Top-3 Telemetry
│   │   ├── index.css                # Tailwind CSS directives
│   │   └── main.jsx                 # React entry point
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   └── tailwind.config.js
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
* **Python** 3.10 or higher
* **Node.js** 18+ and **npm**

### 1. Clone the Repository
```bash
git clone [https://github.com/arsalannxs/BhashaFlow-AI.git](https://github.com/arsalannxs/BhashaFlow-AI.git)
cd BhashaFlow-AI
```

### 2. Backend Setup & Model Training
Open a terminal and run:

```bash
cd backend
python -m venv venv

# Activate virtual environment:
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Mac / Linux:
source venv/bin/activate

# Install dependencies and train the BiGRU model:
pip install -r requirements.txt
python train.py

# Start the FastAPI server:
uvicorn main:app --reload --port 8000
```
*The API will run at `http://127.0.0.1:8000` (Interactive Swagger docs available at `http://127.0.0.1:8000/docs`).*

### 3. Frontend Setup
Open a second terminal window and run:

```bash
cd frontend
npm install
npm run dev
```
*Open `http://localhost:5173` in your browser.*

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/predict` | Runs tone-conditioned BiGRU inference, 3-word lookahead, and code-mix ratio calculation. |

**Sample `POST /api/predict` Request:**
```json
{
  "tone": "PROFESSIONAL",
  "text": "Kal ki meeting ka "
}
```

**Sample Response:**
```json
{
  "tone": "PROFESSIONAL",
  "tone_token": "<TONE_PROFESSIONAL>",
  "top_predictions": [
    { "word": "agenda", "probability": 52.4 },
    { "word": "minutes", "probability": 46.8 },
    { "word": "update", "probability": 0.3 }
  ],
  "ghost_text": "agenda aur update",
  "latency_ms": 8.91,
  "stats": {
    "word_count": 4,
    "hindi_pct": 75,
    "english_pct": 25
  }
}
```

---

## Future Improvements

* **Large-Scale Hinglish Corpus Training:** Scale training on open-source code-mixed corpora such as **L3Cube-HingCorpus** and **LinCE** with subword BPE tokenization to eliminate `<UNK>` tokens.
* **Devanagari ↔ Roman Transliteration:** Add an optional toggle to convert Romanized Hindi words into Devanagari script on the fly.
* **Browser Extension Integration:** Package the inference client as a lightweight Chrome extension for live autocomplete inside Gmail, WhatsApp Web, and Slack.

---

## Author

**Arsalan** — [GitHub (@arsalannxs)](https://github.com/arsalannxs)