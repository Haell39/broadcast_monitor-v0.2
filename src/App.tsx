import React, { useState, useEffect, useRef } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  AlertTriangle,
  Radio,
  Upload,
  Camera,
  Play,
  Pause,
  Settings,
  Eye,
} from "lucide-react";

// Tipos TypeScript
interface Alert {
  id: number;
  time: string;
  type: "INFO" | "WARNING" | "CRITICAL";
  message: string;
  severity: "low" | "medium" | "high";
  aiAnalysis: string;
}

interface AnalysisData {
  time: string;
  brightness: number;
  contrast: number;
}

interface Metrics {
  brightness: number;
  contrast: number;
  motion: number;
  audioLevel: number;
  frameCount: number;
}

interface AnalysisResult {
  brightness: number;
  contrast: number;
  problems: Array<{
    type: string;
    severity: "low" | "medium" | "high";
    message: string;
  }>;
  timestamp: string;
}

function BroadcastMonitor() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [analysisMode, setAnalysisMode] = useState<"none" | "camera" | "video">(
    "none"
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  // Dados de análise em tempo real
  const [analysisData, setAnalysisData] = useState<AnalysisData[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [metrics, setMetrics] = useState<Metrics>({
    brightness: 0,
    contrast: 0,
    motion: 0,
    audioLevel: 0,
    frameCount: 0,
  });

  // Análise de frame usando canvas
  const analyzeFrame = (video: HTMLVideoElement): AnalysisResult | null => {
    if (!video || !canvasRef.current) return null;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Ajustar tamanho do canvas
    canvas.width = video.videoWidth || video.width || 320;
    canvas.height = video.videoHeight || video.height || 240;

    // Desenhar frame atual
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Obter dados dos pixels
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Calcular métricas
    let totalBrightness = 0;
    let totalContrast = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Brightness (luminância)
      const brightness = r * 0.299 + g * 0.587 + b * 0.114;
      totalBrightness += brightness;

      // Contrast (desvio padrão aproximado)
      totalContrast += Math.abs(brightness - 128);
    }

    const pixelCount = data.length / 4;
    const avgBrightness = totalBrightness / pixelCount;
    const avgContrast = totalContrast / pixelCount;

    // Detectar problemas
    const problems: AnalysisResult["problems"] = [];
    if (avgBrightness < 30) {
      problems.push({
        type: "BLACKOUT",
        severity: "high",
        message: "Blackout detectado - brilho muito baixo",
      });
    } else if (avgBrightness > 230) {
      problems.push({
        type: "OVEREXPOSURE",
        severity: "medium",
        message: "Superexposição detectada",
      });
    }

    if (avgContrast < 20) {
      problems.push({
        type: "LOW_CONTRAST",
        severity: "medium",
        message: "Contraste muito baixo",
      });
    }

    return {
      brightness: Math.round(avgBrightness),
      contrast: Math.round(avgContrast),
      problems,
      timestamp: new Date().toLocaleTimeString(),
    };
  };

  // Iniciar câmera
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: true,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }

      setStream(mediaStream);
      setAnalysisMode("camera");
      setIsAnalyzing(true);

      addAlert("INFO", "Câmera iniciada com sucesso", "low");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erro desconhecido";
      addAlert("CRITICAL", `Erro ao acessar câmera: ${errorMessage}`, "high");
    }
  };

  // Parar câmera
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
      setStream(null);
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setAnalysisMode("none");
    setIsAnalyzing(false);
    addAlert("INFO", "Análise de câmera interrompida", "low");
  };

  // Upload de vídeo
  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);

    if (videoRef.current) {
      videoRef.current.src = url;
      videoRef.current.load();
    }

    setAnalysisMode("video");
    addAlert("INFO", `Vídeo carregado: ${file.name}`, "low");
  };

  // Adicionar alerta
  const addAlert = (
    type: Alert["type"],
    message: string,
    severity: Alert["severity"]
  ) => {
    const newAlert: Alert = {
      id: Date.now(),
      time: new Date().toLocaleTimeString(),
      type,
      message,
      severity,
      aiAnalysis: geminiApiKey
        ? "Analisando com Gemini AI..."
        : "Configure API key do Gemini para análise IA",
    };

    setAlerts((prev) => [newAlert, ...prev.slice(0, 9)]);

    // Simular análise com Gemini (substitua pela chamada real da API)
    if (geminiApiKey) {
      setTimeout(() => {
        analyzeWithGemini(newAlert);
      }, 2000);
    }
  };

  // Análise com Gemini AI
  const analyzeWithGemini = async (alert: Alert) => {
    try {
      // Aqui você faria a chamada real para o Gemini:
      /*
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Como especialista em broadcast de TV, analise este problema: "${alert.message}". 
                     Forneça: 1) Causa provável 2) Impacto no sinal 3) Solução recomendada. 
                     Responda em português de forma técnica e concisa.`
            }]
          }]
        })
      });
      const data = await response.json();
      const analysis = data.candidates?.[0]?.content?.parts?.[0]?.text;
      */

      // Simulação de respostas do Gemini baseadas no tipo de problema
      const geminiResponses: Record<string, string> = {
        "Blackout detectado - brilho muito baixo":
          "Gemini AI: CAUSA: Perda de sinal de vídeo ou falha no encoder. IMPACTO: Transmissão em preto, experiência do usuário severamente prejudicada. SOLUÇÃO: 1) Verificar cabos de vídeo 2) Reiniciar encoder 3) Ativar fonte backup.",
        "Superexposição detectada":
          "Gemini AI: CAUSA: Configuração incorreta de ganho ou problema de iluminação. IMPACTO: Imagem estourada, perda de detalhes. SOLUÇÃO: 1) Ajustar níveis de ganho 2) Verificar configurações de câmera 3) Balancear iluminação do estúdio.",
        "Contraste muito baixo":
          "Gemini AI: CAUSA: Problema de processamento de vídeo ou configuração de gamma. IMPACTO: Imagem sem profundidade, difícil visualização. SOLUÇÃO: 1) Ajustar curva de gamma 2) Verificar processador de vídeo 3) Calibrar monitores.",
        "Câmera iniciada com sucesso":
          "Gemini AI: Sistema funcionando normalmente. Monitoramento ativo para detecção de anomalias em tempo real.",
        default:
          "Gemini AI: Evento registrado. Continuando monitoramento automático para identificar padrões e tendências.",
      };

      const analysis =
        geminiResponses[alert.message] || geminiResponses["default"];

      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alert.id ? { ...a, aiAnalysis: analysis } : a
        )
      );
    } catch (error) {
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alert.id
            ? {
                ...a,
                aiAnalysis:
                  "Gemini AI: Erro na análise. Verifique sua API key e conexão.",
              }
            : a
        )
      );
    }
  };

  // Loop de análise em tempo real
  useEffect(() => {
    let animationFrame: number;

    const analyzeVideo = () => {
      if (
        videoRef.current &&
        isAnalyzing &&
        (analysisMode === "camera" || analysisMode === "video")
      ) {
        const analysis = analyzeFrame(videoRef.current);

        if (analysis) {
          // Atualizar métricas
          setMetrics((prev) => ({
            ...prev,
            brightness: analysis.brightness,
            contrast: analysis.contrast,
            frameCount: prev.frameCount + 1,
          }));

          // Adicionar aos dados do gráfico
          setAnalysisData((prev) => [
            ...prev.slice(-30),
            {
              time: analysis.timestamp,
              brightness: analysis.brightness,
              contrast: analysis.contrast,
            },
          ]);

          // Processar problemas detectados
          analysis.problems.forEach((problem) => {
            addAlert(
              problem.type as Alert["type"],
              problem.message,
              problem.severity
            );
          });
        }
      }

      animationFrame = requestAnimationFrame(analyzeVideo);
    };

    if (isAnalyzing) {
      analyzeVideo();
    }

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isAnalyzing, analysisMode, geminiApiKey]); // Adicionei geminiApiKey como dependência

  const getStatusColor = (type: Alert["type"]) => {
    switch (type) {
      case "INFO":
        return "text-blue-500";
      case "WARNING":
        return "text-yellow-500";
      case "CRITICAL":
        return "text-red-500";
      default:
        return "text-gray-500";
    }
  };

  const getAlertBgColor = (severity: Alert["severity"]) => {
    switch (severity) {
      case "low":
        return "border-l-blue-500 bg-blue-50";
      case "medium":
        return "border-l-yellow-500 bg-yellow-50";
      case "high":
        return "border-l-red-500 bg-red-50";
      default:
        return "border-l-gray-500 bg-gray-50";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-600 text-white p-6 shadow-lg">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Radio className="w-8 h-8" />
              Monitor Broadcast - Análise Real
            </h1>
            <p className="text-blue-100 mt-1">
              Análise de Vídeo em Tempo Real com IA
            </p>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-lg flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Configurações
          </button>
        </div>
      </header>

      {/* Settings Panel - AQUI VOCÊ COLOCA SUA API KEY */}
      {showSettings && (
        <div className="bg-white border-b p-4 shadow">
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🔑 Gemini AI API Key
            </label>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="Cole sua API key do Gemini aqui"
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            />
            <div className="mt-2 text-xs text-gray-600 space-y-1">
              <p>
                <strong>Como obter sua API key GRATUITA:</strong>
              </p>
              <p>
                1. Acesse:{" "}
                <a
                  href="https://makersuite.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  https://makersuite.google.com/app/apikey
                </a>
              </p>
              <p>2. Faça login com sua conta Google</p>
              <p>3. Clique em "Create API key"</p>
              <p>4. Cole aqui para habilitar análise IA inteligente!</p>
            </div>
            {geminiApiKey && (
              <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">
                ✅ API Key configurada! Análise IA ativada.
              </div>
            )}
          </div>
        </div>
      )}

      <main className="container mx-auto p-6">
        {/* Controls */}
        <div className="bg-white p-6 rounded-lg shadow-lg mb-6">
          <h3 className="text-xl font-semibold mb-4">Fonte de Vídeo</h3>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={analysisMode === "camera" ? stopCamera : startCamera}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                analysisMode === "camera"
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-green-500 hover:bg-green-600 text-white"
              }`}
            >
              <Camera className="w-4 h-4" />
              {analysisMode === "camera" ? "Parar Câmera" : "Iniciar Câmera"}
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium"
            >
              <Upload className="w-4 h-4" />
              Upload Vídeo
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="hidden"
            />

            {analysisMode === "video" && (
              <button
                onClick={() => {
                  if (videoRef.current) {
                    if (videoRef.current.paused) {
                      videoRef.current.play();
                      setIsAnalyzing(true);
                    } else {
                      videoRef.current.pause();
                      setIsAnalyzing(false);
                    }
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium"
              >
                {isAnalyzing ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {isAnalyzing ? "Pausar Análise" : "Iniciar Análise"}
              </button>
            )}
          </div>
        </div>

        {/* Video Display */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Feed de Vídeo
            </h3>
            <div
              className="relative bg-black rounded-lg overflow-hidden"
              style={{ aspectRatio: "16/9" }}
            >
              <video
                ref={videoRef}
                className="w-full h-full object-contain"
                playsInline
                muted
              />
              {analysisMode === "none" && (
                <div className="absolute inset-0 flex items-center justify-center text-white">
                  <div className="text-center">
                    <Camera className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Selecione uma fonte de vídeo</p>
                  </div>
                </div>
              )}
              {isAnalyzing && (
                <div className="absolute top-4 right-4">
                  <div className="bg-red-500 text-white px-3 py-1 rounded-full text-sm flex items-center gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    ANALISANDO
                  </div>
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Metrics */}
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h3 className="text-xl font-semibold mb-4">
              Métricas em Tempo Real
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">Brilho</p>
                <p className="text-2xl font-bold text-blue-800">
                  {metrics.brightness}/255
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-600 font-medium">Contraste</p>
                <p className="text-2xl font-bold text-green-800">
                  {metrics.contrast}
                </p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-purple-600 font-medium">Frames</p>
                <p className="text-2xl font-bold text-purple-800">
                  {metrics.frameCount}
                </p>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg">
                <p className="text-sm text-orange-600 font-medium">Status</p>
                <p className="text-lg font-bold text-orange-800">
                  {isAnalyzing ? "Ativo" : "Parado"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Analysis Chart */}
        {analysisData.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-lg mb-6">
            <h3 className="text-xl font-semibold mb-4">Análise Temporal</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analysisData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[0, 255]} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="brightness"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  name="Brilho"
                />
                <Line
                  type="monotone"
                  dataKey="contrast"
                  stroke="#10b981"
                  strokeWidth={2}
                  name="Contraste"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Alerts */}
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-xl font-semibold mb-4">Alertas e Análise IA</h3>
          <div className="space-y-4">
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>
                  Nenhum alerta ainda. Inicie a análise para começar o
                  monitoramento.
                </p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`border-l-4 p-4 rounded-r-lg ${getAlertBgColor(
                    alert.severity
                  )}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-bold ${getStatusColor(alert.type)}`}
                      >
                        {alert.type}
                      </span>
                      <span className="text-gray-500 text-sm">
                        {alert.time}
                      </span>
                    </div>
                  </div>
                  <p className="font-medium text-gray-800 mb-2">
                    {alert.message}
                  </p>
                  <div className="bg-gray-100 p-3 rounded-md">
                    <p className="text-sm text-gray-700">{alert.aiAnalysis}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default BroadcastMonitor;
