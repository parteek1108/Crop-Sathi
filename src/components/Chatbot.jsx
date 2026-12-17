import { useState, useRef, useEffect } from 'react';
import './Chatbot.css';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm your AI farming assistant. I can help you with crop recommendations based on your soil type, weather conditions, and farming goals. How can I assist you today?",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateBotResponse = (userMessage) => {
    const message = userMessage.toLowerCase();
    
    if (message.includes('wheat') || message.includes('grain')) {
      return "🌾 Wheat is excellent for Rabi season! It grows well in loamy soil with moderate climate. For best results: sow in November-December, apply NPK fertilizer, and ensure 4-6 irrigations. Expected yield: 40-45 quintals/hectare.";
    }
    
    if (message.includes('rice') || message.includes('paddy')) {
      return "🌾 Rice is perfect for Kharif season! It thrives in clay soil with high water availability. Key tips: transplant in June-July, maintain 2-3 inches water level, apply urea in splits. Expected yield: 60-70 quintals/hectare.";
    }
    
    if (message.includes('maize') || message.includes('corn')) {
      return "🌽 Maize is a versatile Kharif crop! It grows well in well-drained loamy soil. Best practices: sow in June-July, maintain 60x20 cm spacing, apply nitrogen in splits. Expected yield: 50-60 quintals/hectare.";
    }
    
    if (message.includes('cotton')) {
      return "🤍 Cotton is ideal for hot, dry conditions! It requires deep, well-drained soil. Important: sow in April-May, maintain proper spacing, regular pest monitoring is crucial. Expected yield: 15-20 quintals/hectare.";
    }
    
    if (message.includes('potato')) {
      return "🥔 Potato is a profitable Rabi crop! It grows best in sandy loam soil with cool weather. Tips: plant in October-November, earthing up is important, harvest when leaves turn yellow. Expected yield: 250-300 quintals/hectare.";
    }
    
    if (message.includes('tomato')) {
      return "🍅 Tomato is a high-value crop! It needs well-drained soil and moderate climate. Key points: transplant 4-5 week old seedlings, provide support, regular pruning needed. Expected yield: 400-500 quintals/hectare.";
    }
    
    if (message.includes('loamy') || message.includes('loam')) {
      return "🌍 Loamy soil is excellent for most crops! It's well-balanced with good drainage and fertility. Best crops: wheat, maize, cotton, vegetables. Tip: Maintain organic matter with compost.";
    }
    
    if (message.includes('clay')) {
      return "🌍 Clay soil retains water well but may have drainage issues. Best crops: rice, sugarcane, wheat. Tips: Add organic matter, avoid working when wet, consider raised beds for vegetables.";
    }
    
    if (message.includes('sandy')) {
      return "🌍 Sandy soil drains well but needs frequent irrigation. Best crops: groundnut, watermelon, carrots. Tips: Add organic matter, use mulching, frequent light irrigations work better.";
    }
    
    if (message.includes('rain') || message.includes('monsoon')) {
      return "🌧️ Monsoon season is perfect for Kharif crops! Plant rice, maize, cotton, sugarcane. Ensure proper drainage to prevent waterlogging. Monitor for fungal diseases in high humidity.";
    }
    
    if (message.includes('dry') || message.includes('drought')) {
      return "☀️ For dry conditions, choose drought-tolerant crops like bajra, sorghum, groundnut. Use drip irrigation, mulching, and drought-resistant varieties. Water conservation is key!";
    }
    
    if (message.includes('fertilizer') || message.includes('nutrient')) {
      return "🧪 Fertilizer recommendations depend on your crop and soil test. Generally: NPK for balanced nutrition, urea for nitrogen, SSP for phosphorus. Always do soil testing first!";
    }
    
    if (message.includes('pest') || message.includes('insect') || message.includes('disease')) {
      return "🐛 Integrated Pest Management is best! Use resistant varieties, biological control, proper crop rotation. For specific pests, identify first then use targeted treatments. Prevention is better than cure!";
    }
    
    if (message.includes('irrigation') || message.includes('water')) {
      return "💧 Irrigation timing is crucial! Water early morning or evening, check soil moisture at root zone, avoid overwatering. Drip irrigation saves 30-50% water compared to flood irrigation.";
    }
    
    if (message.includes('organic') || message.includes('natural')) {
      return "🌱 Organic farming is sustainable! Use compost, vermicompost, green manures, bio-fertilizers. Crop rotation and companion planting help naturally. It takes 2-3 years for soil transition.";
    }
    
    if (message.includes('price') || message.includes('market') || message.includes('profit')) {
      return "💰 Check current mandi prices before selling! High-value crops: vegetables, fruits, spices. Consider value addition, direct marketing, and contract farming for better profits.";
    }
    
    if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
      return "Hello! I'm here to help with your farming questions. You can ask me about crop recommendations, soil types, fertilizers, irrigation, or any farming advice. What would you like to know?";
    }
    
    if (message.includes('help') || message.includes('assist')) {
      return "I can help you with: 🌾 Crop recommendations, 🌍 Soil management, 🧪 Fertilizer advice, 💧 Irrigation guidance, 🐛 Pest control, 📊 Market information. What specific topic interests you?";
    }
    
    if (message.includes('thank')) {
      return "You're welcome! I'm always here to help with your farming needs. Feel free to ask more questions anytime. Happy farming! 🌾";
    }
    
    return "I understand you're asking about farming, but I need more specific information to help you better. Could you please ask about specific crops, soil types, weather conditions, or farming practices? For example: 'What crops are good for clay soil?' or 'How to grow wheat?'";
  };

  const handleSendMessage = () => {
    if (inputMessage.trim()) {
      const userMessage = {
        id: messages.length + 1,
        text: inputMessage,
        sender: 'user',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, userMessage]);
      
      setTimeout(() => {
        const botResponse = {
          id: messages.length + 2,
          text: generateBotResponse(inputMessage),
          sender: 'bot',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botResponse]);
      }, 1000);

      setInputMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const speakMessage = (text) => {
    if ('speechSynthesis' in window) {
      setIsSpeaking(true);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.8;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      
      speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="chatbot-container">
      <button 
        className="chatbot-toggle"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? '✕' : '🤖'}
      </button>

      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div className="chatbot-title">
              <span className="chatbot-icon">🤖</span>
              <div>
                <h3>AI Farm Assistant</h3>
                <p>Ask me about crops, soil, and farming!</p>
              </div>
            </div>
            <button 
              className="chatbot-close"
              onClick={() => setIsOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((message) => (
              <div 
                key={message.id} 
                className={`message ${message.sender === 'user' ? 'user-message' : 'bot-message'}`}
              >
                <div className="message-content">
                  <p>{message.text}</p>
                  {message.sender === 'bot' && (
                    <button 
                      className="speak-button"
                      onClick={() => speakMessage(message.text)}
                      disabled={isSpeaking}
                    >
                      {isSpeaking ? '🔊' : '🔈'}
                    </button>
                  )}
                </div>
                <span className="message-time">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot-input">
            <div className="input-container">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about crops, soil, fertilizers..."
                disabled={isListening}
              />
              <button 
                className={`voice-button ${isListening ? 'listening' : ''}`}
                onClick={startListening}
                disabled={isListening}
                title="Voice input"
              >
                {isListening ? '🎤' : '🎙️'}
              </button>
              <button 
                className="send-button"
                onClick={handleSendMessage}
                disabled={!inputMessage.trim()}
              >
                📤
              </button>
            </div>
            {isSpeaking && (
              <button 
                className="stop-speaking-button"
                onClick={stopSpeaking}
              >
                Stop Speaking 🔇
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;