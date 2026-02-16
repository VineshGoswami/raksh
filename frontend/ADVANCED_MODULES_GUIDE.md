# Quick Access Guide - Advanced AI Intelligence Modules

## 🚀 How to Access

### Option 1: Direct URL
Open your browser and navigate to:
```
http://localhost:3000/ai-intelligence-advanced
```

### Option 2: From AI Intelligence Page
1. Go to: `http://localhost:3000/ai-intelligence`
2. Click the **"View Advanced Modules"** button at the top
3. You'll be redirected to the advanced page

---

## 📊 What You'll See

The page includes 4 main panels:

### 1. **System Health Panel** (Top)
- API latency monitoring
- Active services status
- Real-time latency chart
- Data freshness indicators
- Model drift status

### 2. **Ensemble Prediction Panel**
- 4 metric cards (Flood %, Landslide %, Confidence %, Agreement %)
- 72-hour trend line chart
- Model accuracy comparison (Ensemble vs CWC Baseline)
- SHAP feature importance chart

### 3. **Trust Index Panel**
- Animated circular progress gauge (0-100 score)
- Reliability band (HIGH/MEDIUM/LOW/VERY_LOW)
- Score components breakdown
- 30-day trust trend chart
- Historical context statistics

### 4. **River Morphology Panel**
- Interactive Leaflet map
- Current river boundary (blue line)
- Historical boundaries (dashed)
- Predicted drift zones (red heatmap)
- Village markers with risk data
- Affected villages list

---

## ✅ Features Working

- ✅ All components load with mock data
- ✅ Charts animate on page load
- ✅ Maps display with multiple layers
- ✅ Auto-refresh (predictions: 5min, health: 10sec)
- ✅ Responsive design (mobile-friendly)
- ✅ Dark enterprise theme

---

## 🔧 Troubleshooting

**If the page doesn't load:**
1. Check that frontend is running: `npm run dev` in `frontend/` directory
2. Verify URL is correct: `http://localhost:3000/ai-intelligence-advanced`
3. Check browser console for errors (F12)

**If components show errors:**
- The mock API endpoints should work automatically
- Check Network tab (F12) to see if API calls are succeeding

---

## 🎨 Customization

All components are located in:
```
frontend/components/ai-intelligence/
├── EnsemblePredictionPanel.tsx
├── RiverMorphologyPanel.tsx
├── TrustIndexPanel.tsx
└── SystemHealthPanel.tsx
```

You can customize:
- Colors in Tailwind classes
- Chart configurations in Recharts
- Map layers in Leaflet
- Refresh intervals in useEffect hooks

---

## 🔌 Connecting to Real Backend

To connect to your Python backend instead of mock data:

**Option 1**: Create `.env.local` file:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

**Option 2**: Edit `lib/api.service.ts`:
```typescript
baseURL: 'http://localhost:5000/api'
```

Then implement these endpoints in your Python backend:
- `GET /api/predictions/latest`
- `GET /api/predictions/trends`
- `GET /api/predictions/explainability`
- `GET /api/trust/latest`
- `GET /api/trust/trends`
- `GET /api/system/health`

---

**Enjoy your new Advanced AI Intelligence Dashboard! 🎉**
