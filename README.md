# 🌱 AI-Based Agricultural Intelligence Platform 🌱

## Problem Statement

Farmers often depend on multiple disconnected sources for agricultural information, including soil reports, weather forecasts, crop disease resources, market prices, and government schemes. This fragmented information makes it difficult to understand how different factors affect their specific crops, soil conditions, and farming activities.

Crop selection may not account for soil and weather suitability, static farming calendars cannot adapt to changing weather, disease identification may be delayed, and farmers may struggle to identify relevant market trends and government benefits. Language and digital accessibility barriers further limit access to reliable agricultural guidance.

## Description

The **AI-Based Agricultural Intelligence Platform** is an integrated, farmer-oriented decision-support system that combines soil, weather, crop health, market, and government-scheme information to provide personalized and context-aware agricultural recommendations.

The platform analyzes soil parameters such as Nitrogen, Phosphorus, Potassium (NPK), and pH along with weather conditions to recommend suitable crops. It provides a dynamic crop calendar that adapts farming activities to weather conditions, AI-based crop disease detection with explanations, and a multilingual agricultural chatbot for personalized assistance.

It also helps farmers explore potentially eligible government schemes, understand market-price trends, rent agricultural equipment, and connect with other farmers through a community forum.

The platform aims to transform fragmented agricultural data into understandable information and actionable insights, supporting better-informed farming decisions.

## Key Features

- **Smart Crop Recommendation:** Recommends suitable crops by analyzing soil nutrients, pH, soil type, location, rainfall, temperature, and humidity.
- **Dynamic Crop Calendar:** Provides adaptive schedules for sowing, irrigation, nutrient monitoring, disease monitoring, and harvesting based on weather conditions and crop stages.
- **AI Crop Disease Detection:** Analyzes uploaded crop images to identify potential diseases and provides confidence indicators, symptoms, prevention, and management guidance.
- **Multilingual Agricultural Chatbot:** Offers conversational, personalized farming guidance in regional languages using crop, soil, and weather context.
- **Government Scheme Navigator:** Identifies potentially relevant government schemes based on farmer profiles, eligibility indicators, required documents, and application information.
- **Market Intelligence:** Displays agricultural market prices, daily and weekly trends, volatility indicators, and comparisons across nearby markets.
- **Agricultural Equipment Renting:** Helps farmers discover available agricultural machinery, check rental details, and request equipment.
- **Farmer Community Forum:** Enables farmers to share experiences, discuss local agricultural issues, and exchange knowledge with other farmers.

## Technologies Used

- **Frontend:** React, TypeScript, Tailwind CSS
- **Backend (Proposed):** Python, FastAPI
- **AI / Machine Learning:** Gemini API, scikit-learn, PyTorch, TensorFlow
- **Computer Vision:** Pretrained models and lightweight CNN architectures
- **Database (Proposed):** PostgreSQL
- **Data Processing:** OCR for extracting information from soil-test reports
- **External Data Sources:** Weather APIs, agricultural market data, and government information sources

## Tools Used

- Visual Studio Code
- Google AI Studio
- Git and GitHub
- Vercel
- Web Browser
- Postman

## Team Members

| Name | Roll Number | Role |
|:---|:---:|:---|
| **Yaswanth Kalis P** | 7376252AD377 | Team Lead, Overall Development and Integration |
| Bharani T | 7376252AD131 | Backend Development and Database Management  |
| Kowsalya P | 7376252AD219 |  AIML Development |
| Sivakani C J | 7376252AD338 | Frontend Development UI/UX Design and Frontend Support |
| Subhashini J | 7376252AD345 | Feature Integration and Project Coordination  |
| Yuvaraj N | 7376252AD380 |  Research, Documentation and Testing |

## How to Run

**1. Clone the repository**

```bash
git clone https://github.com/YaswanthKalis/HackSprint-AgriSense.git
```

**2. Navigate to the project directory**

```bash
cd HackSprint-AgriSense
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create or update the `.env.local` file with the required environment variables, if applicable.

**5. Start the development server**

```bash
npm run dev
```

**6. Open the application**

Open the local URL displayed in the terminal to access the application.
