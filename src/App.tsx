import React, { useState, useEffect } from "react";
import { 
  Calendar, 
  Users, 
  Lock, 
  Download, 
  LogOut, 
  RefreshCw, 
  Plus, 
  Trash, 
  Edit, 
  Check, 
  AlertTriangle, 
  Search,
  BookOpen,
  UserCheck,
  Sparkles,
  Phone,
  Mail,
  CalendarPlus
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";

// Dicionário de Dias da Semana em Português para JavaScript Date (0 = Domingo, ..., 6 = Sábado)
const DIAS_SEMANA_PT = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado"
];

// Integrantes Padrão (conforme index.py)
const DEFAULT_ATLETAS = [
  "Naziozenio", "Gabriel_Pena", "Leandro_Ferreira", "Dornelles",
  "Vilarins", "Koppe", "Rosenthal", "Pedro_Xavier"
];

const DEFAULT_BARRIGAS = [
  "Thales", "Bezerra", "Da_Cruz", "Pires",
  "G_Lazzarotto", "Davi", "Wallison", "Lobao",
  "Petherson", "Zidane", "Matsunaga", "S_Augusto",
  "Marcelo_Gitirana", "Carmo", "Christofari", "Mariano"
];

interface EscalaLinha {
  data: string;
  diaSemana: string;
  integrante: string;
  categoria: "Atleta" | "Barriga Branca";
}

interface EscalaEstado {
  grupos_atletas: string[][];
  grupos_barrigas: string[][];
  indice_atletas: number;
  indice_barrigas: number;
}

export default function App() {
  // --- AUTENTICAÇÃO ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [password, setPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");
  
  // --- ESTADOS DA APLICAÇÃO ---
  const [atletas, setAtletas] = useState<string[]>([]);
  const [barrigas, setBarrigas] = useState<string[]>([]);
  const [escalaEstado, setEscalaEstado] = useState<EscalaEstado>({
    grupos_atletas: [],
    grupos_barrigas: [],
    indice_atletas: 0,
    indice_barrigas: 0
  });

  // --- CONFIGURAÇÃO DE GERAÇÃO ---
  const [startDate, setStartDate] = useState<string>("");
  const [numDays, setNumDays] = useState<number>(12);
  const [reiniciarSorteio, setReiniciarSorteio] = useState<boolean>(false);
  const [apenasSimulacao, setApenasSimulacao] = useState<boolean>(false);
  
  // --- GERADOS E FILTROS ---
  const [escalaGerada, setEscalaGerada] = useState<EscalaLinha[]>([]);
  const [filtroNome, setFiltroNome] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  // --- ESTADO DO CALENDÁRIO ---
  const [currentCalMonth, setCurrentCalMonth] = useState<Date>(new Date());
  const [subView, setSubView] = useState<"tabela" | "calendario">("tabela");

  // --- ESTADO PARA TROCA DE HORÁRIOS ---
  const [selecionadoParaTroca, setSelecionadoParaTroca] = useState<{
    index: number;
    integrante: string;
    data: string;
    categoria: "Atleta" | "Barriga Branca";
  } | null>(null);

  const handleSwapShifts = (indexA: number, indexB: number) => {
    if (indexA === indexB) return;
    const novaEscala = [...escalaGerada];
    const tempIntegrante = novaEscala[indexA].integrante;
    const tempCategoria = novaEscala[indexA].categoria;

    novaEscala[indexA].integrante = novaEscala[indexB].integrante;
    novaEscala[indexA].categoria = novaEscala[indexB].categoria;

    novaEscala[indexB].integrante = tempIntegrante;
    novaEscala[indexB].categoria = tempCategoria;

    setEscalaGerada(novaEscala);
    setSelecionadoParaTroca(null);
    
    setStatusMessage({
      text: `Escala alterada: ${novaEscala[indexA].integrante} e ${novaEscala[indexB].integrante} trocaram de dia com sucesso.`,
      type: "success"
    });
  };

  // Sincroniza o calendário com a data da escala quando gerada
  useEffect(() => {
    if (startDate) {
      const parts = startDate.split("-");
      if (parts.length === 3) {
        setCurrentCalMonth(new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1));
      }
    }
  }, [escalaGerada]);

  // --- GESTÃO DE MILITARES (CAMPOS EXTRA) ---
  const [militaresDetalhes, setMilitaresDetalhes] = useState<Record<string, { numero?: string; email?: string }>>({});
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formMilitar, setFormMilitar] = useState<{
    nome: string;
    categoria: "Atleta" | "Barriga Branca";
    numero: string;
    email: string;
    isEditing: boolean;
    oldNome?: string;
    oldCategoria?: "Atleta" | "Barriga Branca";
  }>({
    nome: "",
    categoria: "Atleta",
    numero: "",
    email: "",
    isEditing: false
  });

  const saveDetalhes = (novosDetalhes: Record<string, { numero?: string; email?: string }>) => {
    setMilitaresDetalhes(novosDetalhes);
    localStorage.setItem("militares_detalhes", JSON.stringify(novosDetalhes));
  };

  const handleSaveMilitar = (e: React.FormEvent) => {
    e.preventDefault();
    const { nome, categoria, numero, email, isEditing, oldNome, oldCategoria } = formMilitar;
    
    if (!nome.trim()) {
      showStatus("O nome é obrigatório.", "error");
      return;
    }
    const nomeLimpo = nome.trim().replace(/\s+/g, '_');

    let novosAtletas = [...atletas];
    let novasBarrigas = [...barrigas];
    let novosDetalhes = { ...militaresDetalhes };

    if (isEditing && oldNome && oldCategoria) {
      if (nomeLimpo !== oldNome) {
        if (novosAtletas.includes(nomeLimpo) || novasBarrigas.includes(nomeLimpo)) {
          showStatus("Este nome já está cadastrado.", "error");
          return;
        }
      }

      if (oldCategoria === "Atleta") {
        novosAtletas = novosAtletas.filter(n => n !== oldNome);
      } else {
        novasBarrigas = novasBarrigas.filter(n => n !== oldNome);
      }
      delete novosDetalhes[oldNome];

      if (categoria === "Atleta") {
        novosAtletas.push(nomeLimpo);
      } else {
        novasBarrigas.push(nomeLimpo);
      }
      novosDetalhes[nomeLimpo] = { numero: numero.trim(), email: email.trim() };

      saveNomes(novosAtletas, novasBarrigas);
      saveDetalhes(novosDetalhes);
      setIsFormOpen(false);
      showStatus(`Militar ${nomeLimpo} atualizado com sucesso!`, "success");
    } else {
      if (novosAtletas.includes(nomeLimpo) || novasBarrigas.includes(nomeLimpo)) {
        showStatus("Este nome já está cadastrado.", "error");
        return;
      }

      if (categoria === "Atleta") {
        novosAtletas.push(nomeLimpo);
      } else {
        novasBarrigas.push(nomeLimpo);
      }
      novosDetalhes[nomeLimpo] = { numero: numero.trim(), email: email.trim() };

      saveNomes(novosAtletas, novasBarrigas);
      saveDetalhes(novosDetalhes);
      setIsFormOpen(false);
      showStatus(`Militar ${nomeLimpo} adicionado com sucesso!`, "success");
    }
  };

  // Carrega estado inicial e sessão
  useEffect(() => {
    // Autenticação persistente por sessão
    const authSession = sessionStorage.getItem("pelotao_auth");
    if (authSession === "true") {
      setIsAuthenticated(true);
    }

    // Carrega militares do localStorage ou padrão
    const localAtletas = localStorage.getItem("atletas_nomes");
    const localBarrigas = localStorage.getItem("barrigas_nomes");
    const atletasCarregados = localAtletas ? JSON.parse(localAtletas) : DEFAULT_ATLETAS;
    const barrigasCarregados = localBarrigas ? JSON.parse(localBarrigas) : DEFAULT_BARRIGAS;
    setAtletas(atletasCarregados);
    setBarrigas(barrigasCarregados);

    const localDetalhes = localStorage.getItem("militares_detalhes");
    if (localDetalhes) {
      setMilitaresDetalhes(JSON.parse(localDetalhes));
    }

    // Carrega estado de rotação (grupos/índices)
    const localEstado = localStorage.getItem("escala_estado");
    if (localEstado) {
      setEscalaEstado(JSON.parse(localEstado));
    }

    // Define data padrão de início como hoje
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, '0');
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const ano = hoje.getFullYear();
    setStartDate(`${ano}-${mes}-${dia}`);
  }, []);

  // Mostra mensagem temporária
  const showStatus = (text: string, type: "success" | "error" | "info" = "info") => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Login handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const senhaLimpa = password.trim().toLowerCase();
    const envPassword = (import.meta.env.VITE_APP_PASSWORD || "bernardo24").trim().toLowerCase();
    
    if (senhaLimpa === envPassword) {
      setIsAuthenticated(true);
      sessionStorage.setItem("pelotao_auth", "true");
      setLoginError("");
      showStatus("Acesso concedido. Bem-vindo!", "success");
    } else {
      setLoginError("Senha incorreta. Tente novamente.");
    }
  };

  // Logout handler
  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("pelotao_auth");
    setPassword("");
  };

  // --- ALGORITMO DE EMBARALHAMENTO E ESCALA (Equivalente ao Python) ---
  
  const shuffleArray = <T,>(array: T[]): T[] => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const divideInGroups = <T,>(array: T[], groupSize: number): T[][] => {
    const result: T[][] = [];
    for (let i = 0; i < array.length; i += groupSize) {
      result.push(array.slice(i, i + groupSize));
    }
    return result;
  };

  // Pula sábados (Sabado = 6 no getDay() do JS)
  const proximoDiaUtil = (d: Date): Date => {
    const data = new Date(d.getTime());
    while (data.getDay() === 6) { // 6 = Sábado
      data.setDate(data.getDate() + 1);
    }
    return data;
  };

  // Executa geração de escala
  const handleGenerate = () => {
    if (!startDate) {
      showStatus("Selecione uma data de início válida.", "error");
      return;
    }

    // Validação de múltiplos de 4
    if (atletas.length % 4 !== 0 || barrigas.length % 4 !== 0) {
      showStatus("O número de militares deve ser múltiplo de 4 (ex: 8 atletas e 16 barrigas brancas).", "error");
      return;
    }

    let estado = { ...escalaEstado };
    const sePrecisaSortear =
      reiniciarSorteio ||
      !estado.grupos_atletas ||
      !estado.grupos_barrigas ||
      estado.grupos_atletas.length === 0 ||
      estado.grupos_barrigas.length === 0;

    let gruposAtletas = estado.grupos_atletas;
    let gruposBarrigas = estado.grupos_barrigas;

    if (sePrecisaSortear) {
      gruposAtletas = divideInGroups(shuffleArray(atletas), 4);
      gruposBarrigas = divideInGroups(shuffleArray(barrigas), 4);
      estado.grupos_atletas = gruposAtletas;
      estado.grupos_barrigas = gruposBarrigas;
      estado.indice_atletas = 0;
      estado.indice_barrigas = 0;
    }

    const nGruposAtletas = gruposAtletas.length;
    const nGruposBarrigas = gruposBarrigas.length;

    let idxA = estado.indice_atletas || 0;
    let idxB = estado.indice_barrigas || 0;

    const linhas: EscalaLinha[] = [];
    
    // Evita timezone shift no parse de YYYY-MM-DD
    const parts = startDate.split("-");
    let dataAtual = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));

    dataAtual = proximoDiaUtil(dataAtual);

    for (let i = 0; i < numDays; i++) {
      const atletasDia = gruposAtletas[idxA % nGruposAtletas] || [];
      const barrigasDia = gruposBarrigas[idxB % nGruposBarrigas] || [];

      const dia = String(dataAtual.getDate()).padStart(2, '0');
      const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
      const ano = dataAtual.getFullYear();
      const dataFormatada = `${dia}/${mes}/${ano}`;
      const diaSemana = DIAS_SEMANA_PT[dataAtual.getDay()];

      atletasDia.forEach((nome) => {
        linhas.push({
          data: dataFormatada,
          diaSemana,
          integrante: nome,
          categoria: "Atleta"
        });
      });

      barrigasDia.forEach((nome) => {
        linhas.push({
          data: dataFormatada,
          diaSemana,
          integrante: nome,
          categoria: "Barriga Branca"
        });
      });

      idxA = (idxA + 1) % nGruposAtletas;
      idxB = (idxB + 1) % nGruposBarrigas;

      const proximo = new Date(dataAtual.getTime());
      proximo.setDate(proximo.getDate() + 1);
      dataAtual = proximoDiaUtil(proximo);
    }

    setEscalaGerada(linhas);

    if (!apenasSimulacao) {
      estado.indice_atletas = idxA;
      estado.indice_barrigas = idxB;
      setEscalaEstado(estado);
      localStorage.setItem("escala_estado", JSON.stringify(estado));
      showStatus("Escala gerada e progresso registrado!", "success");
    } else {
      showStatus("Simulação concluída! Nenhum progresso foi salvo.", "info");
    }
  };

  // Reset total de escala
  const handleResetTotal = () => {
    const gruposAtletas = divideInGroups(shuffleArray(atletas), 4);
    const gruposBarrigas = divideInGroups(shuffleArray(barrigas), 4);
    
    const novoEstado: EscalaEstado = {
      grupos_atletas: gruposAtletas,
      grupos_barrigas: gruposBarrigas,
      indice_atletas: 0,
      indice_barrigas: 0
    };

    setEscalaEstado(novoEstado);
    localStorage.setItem("escala_estado", JSON.stringify(novoEstado));
    setEscalaGerada([]);
    showStatus("Rotação zerada e grupos re-sorteados com sucesso!", "success");
  };

  // --- CRUD MILITARES ---
  
  const saveNomes = (novosAtletas: string[], novasBarrigas: string[]) => {
    setAtletas(novosAtletas);
    setBarrigas(novasBarrigas);
    localStorage.setItem("atletas_nomes", JSON.stringify(novosAtletas));
    localStorage.setItem("barrigas_nomes", JSON.stringify(novasBarrigas));
    
    // Atualiza também o estado de grupos
    const gruposAtletas = divideInGroups(shuffleArray(novosAtletas), 4);
    const gruposBarrigas = divideInGroups(shuffleArray(novasBarrigas), 4);
    
    const novoEstado: EscalaEstado = {
      ...escalaEstado,
      grupos_atletas: gruposAtletas,
      grupos_barrigas: gruposBarrigas,
      indice_atletas: 0,
      indice_barrigas: 0
    };
    
    setEscalaEstado(novoEstado);
    localStorage.setItem("escala_estado", JSON.stringify(novoEstado));
  };

  const handleRemoveAtleta = (idx: number) => {
    const nome = atletas[idx];
    const filtrados = atletas.filter((_, i) => i !== idx);
    saveNomes(filtrados, barrigas);
    
    const novosDetalhes = { ...militaresDetalhes };
    delete novosDetalhes[nome];
    saveDetalhes(novosDetalhes);
    
    showStatus("Atleta removido.", "info");
  };

  const handleRemoveBarriga = (idx: number) => {
    const nome = barrigas[idx];
    const filtrados = barrigas.filter((_, i) => i !== idx);
    saveNomes(atletas, filtrados);

    const novosDetalhes = { ...militaresDetalhes };
    delete novosDetalhes[nome];
    saveDetalhes(novosDetalhes);

    showStatus("Barriga Branca removido.", "info");
  };

  // --- EXPORTAR CSV ---
  
  const handleExportCSV = () => {
    if (escalaGerada.length === 0) {
      showStatus("Nenhuma escala gerada para exportar.", "error");
      return;
    }

    // Cabecalhos do CSV
    let csvContent = "Data,Dia da Semana,Integrante,Categoria\r\n";
    
    escalaGerada.forEach((linha) => {
      csvContent += `"${linha.data}","${linha.diaSemana}","${linha.integrante}","${linha.categoria}"\r\n`;
    });

    // Adiciona o caractere UTF-8 BOM para garantir acentos corretos no Excel (Windows)
    const bom = "\uFEFF";
    const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `escala_faxina_${startDate.replace(/-/g, "")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showStatus("Planilha CSV exportada com sucesso!", "success");
  };

  // --- EXPORTAR CALENDÁRIO / DISPARAR INVITES ---

  const getGoogleCalendarUrl = (dateStr: string, names: string[], emails: string[]) => {
    const parts = dateStr.split("/");
    if (parts.length !== 3) return "";
    const day = parts[0];
    const month = parts[1];
    const year = parts[2];
    
    const start = `${year}${month}${day}`;
    
    // Calculate next day for exclusive end date
    const startD = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    const endD = new Date(startD.getTime() + 24 * 60 * 60 * 1000);
    const endDay = String(endD.getDate()).padStart(2, '0');
    const endMonth = String(endD.getMonth() + 1).padStart(2, '0');
    const endYear = endD.getFullYear();
    const end = `${endYear}${endMonth}${endDay}`;
    
    const title = encodeURIComponent("Escala de Faxina - Pelotão Bernardo");
    const details = encodeURIComponent(
      `Serviço de Faxina do Pelotão Bernardo.\n\nMilitares de serviço no dia:\n${names.map(n => `- ${n.replace(/_/g, ' ')}`).join('\n')}`
    );
    const guests = encodeURIComponent(emails.join(','));
    
    return `https://calendar.google.com/calendar/r/eventedit?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&add=${guests}`;
  };

  const handleDownloadICS = () => {
    if (escalaGerada.length === 0) {
      showStatus("Nenhuma escala gerada para exportar.", "error");
      return;
    }

    let icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Pelotao Bernardo//Escala de Faxina//PT",
      "CALSCALE:GREGORIAN",
      "METHOD:REQUEST"
    ];

    // Group by date
    const eventsByDate: Record<string, { dateStr: string; lines: EscalaLinha[] }> = {};
    escalaGerada.forEach(linha => {
      if (!eventsByDate[linha.data]) {
        eventsByDate[linha.data] = { dateStr: linha.data, lines: [] };
      }
      eventsByDate[linha.data].lines.push(linha);
    });

    Object.values(eventsByDate).forEach((group, index) => {
      const parts = group.dateStr.split("/");
      if (parts.length !== 3) return;
      const day = parts[0];
      const month = parts[1];
      const year = parts[2];
      const start = `${year}${month}${day}`;

      const startD = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      const endD = new Date(startD.getTime() + 24 * 60 * 60 * 1000);
      const endDay = String(endD.getDate()).padStart(2, '0');
      const endMonth = String(endD.getMonth() + 1).padStart(2, '0');
      const endYear = endD.getFullYear();
      const end = `${endYear}${endMonth}${endDay}`;

      icsLines.push("BEGIN:VEVENT");
      icsLines.push(`UID:faxina-${start}-${index}@pelotaobernardo.com`);
      icsLines.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`);
      icsLines.push(`DTSTART;VALUE=DATE:${start}`);
      icsLines.push(`DTEND;VALUE=DATE:${end}`);
      icsLines.push("SUMMARY:Escala de Faxina - Pelotão Bernardo");

      const nomes = group.lines.map(l => l.integrante.replace(/_/g, ' '));
      const desc = `Serviço de Faxina do Pelotão Bernardo.\\n\\nMilitares escalados:\\n${nomes.map(n => `- ${n}`).join('\\n')}`;
      icsLines.push(`DESCRIPTION:${desc}`);

      // Add attendees (using vitorsiqueiralobao@gmail.com as fallback if no email is set)
      group.lines.forEach(l => {
        const email = militaresDetalhes[l.integrante]?.email || "vitorsiqueiralobao@gmail.com";
        icsLines.push(`ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN="${l.integrante.replace(/_/g, ' ')}":mailto:${email}`);
      });

      icsLines.push("END:VEVENT");
    });

    icsLines.push("END:VCALENDAR");

    const icsString = icsLines.join("\r\n");
    const blob = new Blob([icsString], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "escala_faxina_convites.ics");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showStatus("Arquivo de convites .ICS baixado com sucesso!", "success");
  };

  // --- INTERFACE LOGIN ---
  
  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 overflow-hidden">
        {/* Glows Decorativos de Fundo */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-emerald-500/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[350px] h-[350px] bg-teal-500/10 rounded-full blur-[80px] pointer-events-none" />

        <div className="w-full max-w-md z-10 transition-all duration-300">
          <div className="text-center mb-8">
            <div className="inline-flex p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 mb-3 shadow-[0_0_20px_rgba(16,185,129,0.15)] animate-pulse">
              <Calendar className="w-10 h-10 text-emerald-400" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100 font-heading">
              Pelotão Bernardo
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Escala de Faxina Inteligente e Aleatorizada
            </p>
          </div>

          <Card className="border-zinc-800/80 bg-zinc-900/60 backdrop-blur-xl shadow-2xl">
            <CardHeader className="space-y-1 border-b border-zinc-800/60 pb-5">
              <CardTitle className="text-xl text-zinc-100 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                Painel Restrito
              </CardTitle>
              <CardDescription className="text-zinc-400 text-xs">
                Por favor, insira a chave de segurança para gerenciar a escala.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleLogin}>
              <CardContent className="space-y-4 pt-5">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-zinc-300 text-xs uppercase tracking-wider font-semibold">Chave de Acesso</Label>
                  <div className="relative">
                    <Input 
                      id="password" 
                      type="password" 
                      placeholder="••••••••" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-zinc-950/80 border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-emerald-500/50 focus-visible:border-emerald-500 pr-10"
                    />
                    <div className="absolute right-3 top-2.5 text-zinc-600">
                      <Lock className="w-4 h-4" />
                    </div>
                  </div>
                  {loginError && (
                    <p className="text-destructive text-xs font-medium flex items-center gap-1 animate-bounce">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {loginError}
                    </p>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3 pb-6">
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold tracking-wide transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] hover:shadow-[0_0_20px_rgba(16,185,129,0.4)]">
                  Destravar Painel
                </Button>
                
                {/* Dica amigável */}
                <div className="text-center pt-2 border-t border-zinc-800/40 w-full">
                  <p className="text-[11px] text-zinc-500 font-medium">
                    Dica: a senha é configurada via variável de ambiente (<code className="bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800 text-emerald-400">VITE_APP_PASSWORD</code>).
                  </p>
                </div>
              </CardFooter>
            </form>
          </Card>
          
          <div className="text-center mt-6">
            <span className="text-xs text-zinc-600 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-500/50" /> Desenvolvido para uso interno no Pelotão
            </span>
          </div>
        </div>
      </div>
    );
  }

  // --- AUXILIARES DO CALENDÁRIO ---
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const daysInMonth = lastDay.getDate();
    const startOffset = firstDay.getDay(); // 0 = Domingo, 1 = Segunda...
    
    const daysArray: (Date | null)[] = [];
    
    // Preenche os dias vazios da semana anterior
    for (let i = 0; i < startOffset; i++) {
      daysArray.push(null);
    }
    
    // Preenche os dias do mês atual
    for (let d = 1; d <= daysInMonth; d++) {
      daysArray.push(new Date(year, month, d));
    }
    
    // Preenche os dias vazios da semana posterior
    while (daysArray.length % 7 !== 0) {
      daysArray.push(null);
    }
    
    return daysArray;
  };

  const prevMonth = () => {
    setCurrentCalMonth(new Date(currentCalMonth.getFullYear(), currentCalMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentCalMonth(new Date(currentCalMonth.getFullYear(), currentCalMonth.getMonth() + 1, 1));
  };

  // --- INTERFACE PRINCIPAL ---

  // Filtra escala
  const escalaFiltrada = escalaGerada.filter((linha) =>
    linha.integrante.toLowerCase().includes(filtroNome.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative pb-10">
      
      {/* Toast Notification no topo */}
      {statusMessage && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg border shadow-lg transition-all duration-300 transform translate-y-0 ${
          statusMessage.type === "success" 
            ? "bg-emerald-950/90 border-emerald-800 text-emerald-300"
            : statusMessage.type === "error"
            ? "bg-red-950/90 border-red-800 text-red-300"
            : "bg-zinc-900/90 border-zinc-800 text-zinc-300"
        }`}>
          {statusMessage.type === "success" && <Check className="w-4 h-4 shrink-0" />}
          {statusMessage.type === "error" && <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span className="text-sm font-medium">{statusMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/40 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
              <Calendar className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-200 tracking-tight font-heading leading-tight flex items-center gap-2">
                Pelotão Bernardo 
                <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30 uppercase tracking-wider font-semibold font-sans">
                  SaaS Local
                </span>
              </h2>
              <p className="text-[11px] text-zinc-500">Escala de Faxina com Garantia de Rotação Justa</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-500 hidden md:inline-flex items-center gap-1.5 bg-zinc-900 px-2.5 py-1 rounded-full border border-zinc-800/80">
              <UserCheck className="w-3.5 h-3.5 text-zinc-400" />
              {atletas.length} Atletas • {barrigas.length} Barrigas
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="text-zinc-400 hover:text-zinc-200 border-zinc-800 hover:bg-zinc-900/60 flex items-center gap-1.5 h-8 text-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl w-full mx-auto px-4 mt-6 flex-grow flex flex-col md:flex-row gap-6">
        
        {/* Painel Esquerdo: Menu e Controles de Configuração */}
        <div className="w-full md:w-80 shrink-0 flex flex-col gap-4">
          
          <Card className="border-zinc-800/80 bg-zinc-900/30 backdrop-blur-xl">
            <CardHeader className="pb-3 border-b border-zinc-800/50">
              <CardTitle className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Configuração da Escala</CardTitle>
              <CardDescription className="text-zinc-500 text-[11px]">Determine o ponto de partida e o escopo da escala</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {/* Data Início */}
              <div className="space-y-1.5">
                <Label htmlFor="start-date" className="text-zinc-400 text-xs">Data de Início</Label>
                <Input 
                  id="start-date" 
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-zinc-950 border-zinc-800 text-zinc-300 text-sm focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500"
                />
              </div>

              {/* Quantidade de Dias */}
              <div className="space-y-1.5">
                <Label htmlFor="num-days" className="text-zinc-400 text-xs">Dias Úteis de Trabalho (Sem Sábados)</Label>
                <div className="flex items-center gap-2">
                  <Input 
                    id="num-days" 
                    type="number"
                    min="1"
                    max="60"
                    value={numDays}
                    onChange={(e) => setNumDays(parseInt(e.target.value) || 12)}
                    className="bg-zinc-950 border-zinc-800 text-zinc-300 text-sm focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500 w-24"
                  />
                  <span className="text-xs text-zinc-500">
                    ≈ {Math.ceil(numDays / 6)} semanas
                  </span>
                </div>
              </div>

              {/* Flags de Geração */}
              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer group select-none">
                  <input 
                    type="checkbox"
                    checked={apenasSimulacao}
                    onChange={(e) => setApenasSimulacao(e.target.checked)}
                    className="mt-0.5 rounded border-zinc-800 bg-zinc-950 text-emerald-500 focus:ring-emerald-500/20"
                  />
                  <div className="grid gap-0.5 leading-none">
                    <span className="text-xs font-medium text-zinc-300 group-hover:text-zinc-200">Apenas Simular</span>
                    <span className="text-[10px] text-zinc-500">Gera a escala sem avançar os índices de folga no banco</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer group select-none">
                  <input 
                    type="checkbox"
                    checked={reiniciarSorteio}
                    onChange={(e) => setReiniciarSorteio(e.target.checked)}
                    className="mt-0.5 rounded border-zinc-800 bg-zinc-950 text-emerald-500 focus:ring-emerald-500/20"
                  />
                  <div className="grid gap-0.5 leading-none">
                    <span className="text-xs font-medium text-zinc-300 group-hover:text-zinc-200">Ressortear Grupos</span>
                    <span className="text-[10px] text-zinc-500">Gera nova formação de grupos e zera os índices de rotação</span>
                  </div>
                </label>
              </div>
            </CardContent>
            <CardFooter className="border-t border-zinc-800/50 pt-4 pb-4">
              <Button 
                onClick={handleGenerate}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4 animate-spin-hover" />
                Gerar Escala
              </Button>
            </CardFooter>
          </Card>

          {/* Card de Status da Rotação */}
          <Card className="border-zinc-800/80 bg-zinc-900/10">
            <CardHeader className="pb-2 border-b border-zinc-800/50">
              <CardTitle className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Indicadores de Rotação</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3 pb-3 space-y-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-500">Índice Atletas:</span>
                <span className="font-mono bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-300">
                  Grupo {((escalaEstado.indice_atletas || 0) % 2) === 0 ? "A" : "B"} ({escalaEstado.indice_atletas || 0})
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-500">Índice Barrigas:</span>
                <span className="font-mono bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-300">
                  Grupo {String.fromCharCode(65 + ((escalaEstado.indice_barrigas || 0) % 4))} ({escalaEstado.indice_barrigas || 0})
                </span>
              </div>
              
              <div className="pt-2 border-t border-zinc-800/40 text-[10px] text-zinc-500 flex flex-col gap-1">
                <span>• Atletas folgam 1 dia entre as escalas</span>
                <span>• Barrigas Brancas folgam 3 dias entre escalas</span>
              </div>

              {/* Botão perigoso para redefinir */}
              <div className="pt-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" className="w-full text-red-500 hover:text-red-400 hover:bg-red-950/20 text-[10px] h-6 border border-zinc-800/50">
                      Reiniciar Rotação (Zerar)
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                    <DialogHeader>
                      <DialogTitle className="text-zinc-100">Zerar todos os grupos e rotações?</DialogTitle>
                      <DialogDescription className="text-zinc-400">
                        Esta ação irá embaralhar os nomes novamente e criar novos grupos para Atletas e Barrigas Brancas. O histórico de rotações será zerado.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline" className="border-zinc-800 hover:bg-zinc-800 text-zinc-300" onClick={() => {}}>Cancelar</Button>
                      <Button className="bg-red-600 hover:bg-red-500 text-white font-bold" onClick={handleResetTotal}>Sim, Re-sortear e Zerar</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Painel Central/Direito: Conteúdo em Abas */}
        <div className="flex-grow flex flex-col">
          <Tabs defaultValue="visualizar" className="w-full flex-grow flex flex-col">
            <TabsList className="bg-zinc-900/50 border border-zinc-800/80 p-1 w-full justify-start gap-1 rounded-xl mb-4">
              <TabsTrigger value="visualizar" className="flex items-center gap-1.5 text-xs px-4 py-2 text-zinc-400 hover:text-zinc-200 data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 rounded-lg">
                <Calendar className="w-3.5 h-3.5" />
                Escala Gerada
              </TabsTrigger>
              <TabsTrigger value="militares" className="flex items-center gap-1.5 text-xs px-4 py-2 text-zinc-400 hover:text-zinc-200 data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 rounded-lg">
                <Users className="w-3.5 h-3.5" />
                Gerenciar Militares ({atletas.length + barrigas.length})
              </TabsTrigger>
              <TabsTrigger value="grupos" className="flex items-center gap-1.5 text-xs px-4 py-2 text-zinc-400 hover:text-zinc-200 data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 rounded-lg">
                <BookOpen className="w-3.5 h-3.5" />
                Grupos Sorteados
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: VISUALIZAR ESCALA */}
            <TabsContent value="visualizar" className="flex-grow flex flex-col focus-visible:outline-none">
              
              <Card className="border-zinc-800/80 bg-zinc-900/30 backdrop-blur-xl flex-grow flex flex-col">
                <CardHeader className="pb-3 border-b border-zinc-800/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-bold text-zinc-200">Resultados da Escala de Faxina</CardTitle>
                    <CardDescription className="text-zinc-500 text-xs">Filtre ou faça o download da escala no formato de sua preferência.</CardDescription>
                  </div>
                  
                  {escalaGerada.length > 0 && (
                    <div className="flex items-center gap-3">
                      {/* Sub-Tabs Selector */}
                      <div className="bg-zinc-950/60 border border-zinc-800 p-0.5 rounded-lg flex items-center shadow-inner">
                        <button
                          onClick={() => setSubView("tabela")}
                          className={`text-xs px-3 py-1 rounded-md font-medium transition-all duration-200 flex items-center gap-1.5 ${
                            subView === "tabela"
                              ? "bg-zinc-800 text-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                              : "text-zinc-400 hover:text-zinc-300"
                          }`}
                        >
                          <span>Tabela</span>
                        </button>
                        <button
                          onClick={() => setSubView("calendario")}
                          className={`text-xs px-3 py-1 rounded-md font-medium transition-all duration-200 flex items-center gap-1.5 ${
                            subView === "calendario"
                              ? "bg-zinc-800 text-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                              : "text-zinc-400 hover:text-zinc-300"
                          }`}
                        >
                          <span>Calendário</span>
                        </button>
                      </div>

                      <Button 
                        size="sm"
                        variant="outline"
                        onClick={handleExportCSV}
                        className="bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-300 text-xs h-8 px-3"
                      >
                        <Download className="w-3.5 h-3.5 mr-1" />
                        Exportar CSV
                      </Button>

                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold text-xs h-8 px-3 cursor-pointer shadow-lg shadow-emerald-950/20"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 mr-1" />
                            Disparar Invites
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px] bg-zinc-900 border-zinc-800 text-zinc-100 max-h-[85vh] flex flex-col p-6">
                          <DialogHeader className="pb-3 border-b border-zinc-800">
                            <DialogTitle className="text-zinc-200 font-bold flex items-center gap-2">
                              <CalendarPlus className="w-5 h-5 text-emerald-400" />
                              Disparar Invites de Calendário
                            </DialogTitle>
                            <DialogDescription className="text-zinc-400 text-xs">
                              Selecione um dia da escala para enviar convites no Google Agenda dos militares escalados, ou baixe o arquivo completo (.ICS) para importar tudo em lote de uma vez.
                            </DialogDescription>
                          </DialogHeader>
                          
                          <div className="flex flex-col gap-4 py-4 flex-grow overflow-hidden">
                            {/* Dica e Botão ICS */}
                            <div className="bg-zinc-950/60 border border-zinc-800 rounded-lg p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
                              <div className="text-left">
                                <h4 className="text-xs font-bold text-zinc-300">Importação Completa em Lote</h4>
                                <p className="text-[10px] text-zinc-400 max-w-sm mt-0.5">
                                  Baixe o arquivo de calendário e importe-o no Google Agenda para adicionar todas as datas e enviar convites para todos os e-mails automaticamente.
                                </p>
                              </div>
                              <Button 
                                size="sm" 
                                onClick={handleDownloadICS}
                                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs border border-zinc-700 px-3 cursor-pointer w-full sm:w-auto"
                              >
                                <Download className="w-3.5 h-3.5 mr-1.5" />
                                Baixar Arquivo .ICS
                              </Button>
                            </div>

                            {/* Lista de Turnos por Dia */}
                            <div className="flex-grow overflow-y-auto max-h-[350px] border border-zinc-800 rounded-lg bg-zinc-950/20 pr-1">
                              <Table className="w-full">
                                <TableHeader className="bg-zinc-900/90 sticky top-0 z-15">
                                  <TableRow className="border-b border-zinc-800 hover:bg-transparent">
                                    <TableHead className="text-zinc-400 text-xs w-28">Data</TableHead>
                                    <TableHead className="text-zinc-400 text-xs">Militares Escalados</TableHead>
                                    <TableHead className="text-zinc-400 text-xs text-right w-36">Ação</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {Object.values(
                                    escalaGerada.reduce<Record<string, { dateStr: string; diaSemana: string; linhas: EscalaLinha[] }>>((acc, curr) => {
                                      if (!acc[curr.data]) {
                                        acc[curr.data] = { dateStr: curr.data, diaSemana: curr.diaSemana, linhas: [] };
                                      }
                                      acc[curr.data].linhas.push(curr);
                                      return acc;
                                    }, {})
                                  ).map((group, idx) => {
                                    const names = group.linhas.map(l => l.integrante);
                                    const emails = group.linhas.map(l => militaresDetalhes[l.integrante]?.email || "vitorsiqueiralobao@gmail.com");
                                    const googleUrl = getGoogleCalendarUrl(group.dateStr, names, emails);

                                    return (
                                      <TableRow key={idx} className="border-b border-zinc-800/60 hover:bg-zinc-900/30">
                                        <TableCell className="py-2 text-xs font-medium text-zinc-300">
                                          <div>{group.dateStr}</div>
                                          <div className="text-[10px] text-zinc-500 font-normal">{group.diaSemana}</div>
                                        </TableCell>
                                        <TableCell className="py-2 text-xs text-zinc-400">
                                          <div className="flex flex-wrap gap-1 max-w-[280px]">
                                            {names.map((n, i) => {
                                              const hasEmail = !!militaresDetalhes[n]?.email;
                                              return (
                                                <span 
                                                  key={i} 
                                                  className={`text-[9px] px-1.5 py-0.5 rounded border ${
                                                    hasEmail 
                                                      ? "bg-zinc-900 border-zinc-850 text-zinc-300" 
                                                      : "bg-amber-950/20 border-amber-900/40 text-amber-400"
                                                  }`}
                                                  title={hasEmail ? militaresDetalhes[n]?.email : "Sem e-mail (usará vitorsiqueiralobao@gmail.com)"}
                                                >
                                                  {n.replace(/_/g, ' ')}
                                                </span>
                                              );
                                            })}
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-2 text-right">
                                          <Button
                                            size="xs"
                                            onClick={() => window.open(googleUrl, "_blank")}
                                            className="bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold text-[10px] px-2 py-1 h-7 cursor-pointer"
                                          >
                                            <CalendarPlus className="w-3 h-3 mr-1" />
                                            Enviar p/ Google
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </div>
                          </div>

                          <DialogFooter className="pt-3 border-t border-zinc-800 flex items-center justify-between sm:justify-between text-[10px] text-zinc-500">
                            <span>* Destacados em amarelo usarão e-mail de teste.</span>
                            <DialogClose asChild>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="border-zinc-800 hover:bg-zinc-800 text-zinc-300"
                              >
                                Fechar
                              </Button>
                            </DialogClose>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                </CardHeader>
                
                <CardContent className="pt-4 flex-grow flex flex-col">
                  {escalaGerada.length === 0 ? (
                    <div className="flex-grow flex flex-col items-center justify-center py-20 text-center px-4">
                      <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-full mb-4 text-zinc-500 animate-bounce">
                        <Calendar className="w-8 h-8 text-zinc-400" />
                      </div>
                      <h3 className="text-zinc-300 font-semibold mb-1">Nenhuma escala ativa</h3>
                      <p className="text-zinc-500 text-xs max-w-sm">
                        Preencha os dados do menu ao lado e clique em **Gerar Escala** para processar a rotação dos grupos.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col flex-grow">
                      {/* Banner de Troca de Escala */}
                      {selecionadoParaTroca && (
                        <div className="mb-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 flex items-center justify-between shadow-lg animate-in fade-in slide-in-from-top-2 duration-200">
                          <div className="flex items-center gap-2.5 text-xs text-emerald-300">
                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                            <span>
                              Trocando o turno de <strong>{selecionadoParaTroca.integrante}</strong> ({selecionadoParaTroca.categoria}) do dia <strong>{selecionadoParaTroca.data}</strong>. Clique em outro militar na tabela ou no calendário para trocar as datas.
                            </span>
                          </div>
                          <Button 
                            size="xs" 
                            variant="ghost" 
                            onClick={() => setSelecionadoParaTroca(null)}
                            className="text-zinc-400 hover:text-zinc-200 text-xs px-2.5 py-1 h-7 border border-zinc-800 hover:bg-zinc-800 cursor-pointer"
                          >
                            Cancelar Troca
                          </Button>
                        </div>
                      )}

                      {/* Barra de Filtro */}
                      <div className="relative mb-4">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-600" />
                        <Input 
                          placeholder="Pesquisar por nome de integrante para filtrar na tabela e destacar no calendário..."
                          value={filtroNome}
                          onChange={(e) => setFiltroNome(e.target.value)}
                          className="bg-zinc-950 border-zinc-800 text-zinc-300 text-xs pl-9 focus-visible:ring-emerald-500/20"
                        />
                        {filtroNome && (
                          <button 
                            onClick={() => setFiltroNome("")}
                            className="absolute right-3 top-2 text-xs text-zinc-500 hover:text-zinc-300 font-medium"
                          >
                            Limpar
                          </button>
                        )}
                      </div>

                      {/* Alternação de Visualização: Tabela vs Calendário */}
                      <div className="flex-grow flex flex-col">
                        {/* 1. Modo Tabela */}
                        {subView === "tabela" && (
                          <div className="w-full flex flex-col transition-all duration-200">
                            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                              <span>Lista de Turnos</span>
                              <span className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded font-normal font-sans">
                                {escalaFiltrada.length} registros
                              </span>
                            </h3>
                            
                            <div className="overflow-x-auto border border-zinc-800 rounded-lg max-h-[600px] bg-zinc-950/20">
                              <Table className="w-full">
                                <TableHeader className="bg-zinc-900/80 sticky top-0 z-10">
                                  <TableRow className="border-b border-zinc-800 hover:bg-zinc-900">
                                    <TableHead className="text-zinc-400 text-xs">Data</TableHead>
                                    <TableHead className="text-zinc-400 text-xs">Dia da Semana</TableHead>
                                    <TableHead className="text-zinc-400 text-xs">Integrante</TableHead>
                                    <TableHead className="text-zinc-400 text-xs">Categoria</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {escalaFiltrada.map((linha, index) => {
                                    const idxOrig = escalaGerada.indexOf(linha);
                                    const isSelectedForSwap = selecionadoParaTroca !== null && selecionadoParaTroca.index === idxOrig;
                                    const isTargetForSwap = selecionadoParaTroca !== null && selecionadoParaTroca.index !== idxOrig;
                                    const isSearchMatch = filtroNome && linha.integrante.toLowerCase().includes(filtroNome.toLowerCase());
                                    
                                    return (
                                      <TableRow 
                                        key={index} 
                                        onClick={() => {
                                          if (selecionadoParaTroca === null) {
                                            setSelecionadoParaTroca({
                                              index: idxOrig,
                                              integrante: linha.integrante,
                                              data: linha.data,
                                              categoria: linha.categoria
                                            });
                                          } else if (selecionadoParaTroca.index === idxOrig) {
                                            setSelecionadoParaTroca(null);
                                          } else {
                                            handleSwapShifts(selecionadoParaTroca.index, idxOrig);
                                          }
                                        }}
                                        className={`border-b border-zinc-800 hover:bg-zinc-900/60 cursor-pointer transition-all duration-200 ${
                                          isSelectedForSwap
                                            ? "bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-500 ring-inset shadow-[0_0_15px_rgba(16,185,129,0.3)] animate-pulse"
                                            : isTargetForSwap
                                            ? "hover:bg-emerald-950/10 hover:text-emerald-300 border-dashed border-emerald-800/40"
                                            : isSearchMatch
                                            ? "bg-emerald-950/20 text-emerald-300 hover:bg-emerald-950/30" 
                                            : ""
                                        }`}
                                      >
                                        <TableCell className="py-2.5 font-mono text-zinc-300 text-xs">{linha.data}</TableCell>
                                        <TableCell className="py-2.5 text-zinc-300 text-xs font-medium">
                                          {linha.diaSemana === "Domingo" ? (
                                            <span className="text-red-400/80 font-bold">{linha.diaSemana}</span>
                                          ) : (
                                            linha.diaSemana
                                          )}
                                        </TableCell>
                                        <TableCell className="py-2.5 font-bold text-zinc-100 text-xs">
                                          {linha.integrante}
                                        </TableCell>
                                        <TableCell className="py-2.5 text-xs">
                                          {linha.categoria === "Atleta" ? (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 animate-in fade-in">
                                              Atleta
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-in fade-in">
                                              Barriga Branca
                                            </span>
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </div>
                            {escalaFiltrada.length === 0 && (
                              <p className="text-center py-6 text-zinc-500 text-xs border border-dashed border-zinc-800 rounded-lg mt-2">
                                Nenhum resultado encontrado para "{filtroNome}".
                              </p>
                            )}
                            <div className="mt-3 text-xs text-zinc-500 flex items-center justify-between">
                              <span>* Escala gerada com {escalaGerada.length} registros</span>
                            </div>
                          </div>
                        )}

                        {/* 2. Modo Calendário */}
                        {subView === "calendario" && (
                          <div className="w-full flex flex-col transition-all duration-200">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                                <span>Calendário Mensal</span>
                                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold font-sans uppercase">
                                  Visual
                                </span>
                              </h3>
                              
                              {/* Navegação */}
                              <div className="flex items-center gap-2">
                                <Button size="xs" variant="outline" onClick={prevMonth} className="h-6 w-6 p-0 border-zinc-800 hover:bg-zinc-800 text-zinc-300">
                                  ‹
                                </Button>
                                <span className="text-xs font-bold text-zinc-300 min-w-[110px] text-center capitalize font-sans">
                                  {currentCalMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                                </span>
                                <Button size="xs" variant="outline" onClick={nextMonth} className="h-6 w-6 p-0 border-zinc-800 hover:bg-zinc-800 text-zinc-300">
                                  ›
                                </Button>
                              </div>
                            </div>

                            {/* Grade do Calendário */}
                            <div className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900/10">
                              {/* Dias da semana */}
                              <div className="grid grid-cols-7 border-b border-zinc-800 bg-zinc-900/40 text-center py-2 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                                <div>Dom</div>
                                <div>Seg</div>
                                <div>Ter</div>
                                <div>Qua</div>
                                <div>Qui</div>
                                <div>Sex</div>
                                <div>Sáb</div>
                              </div>
                              
                              {/* Células de dias */}
                              <div className="grid grid-cols-7 bg-zinc-950/20">
                                {getDaysInMonth(currentCalMonth).map((dia, idx) => {
                                  if (!dia) {
                                    return <div key={`empty-${idx}`} className="border-r border-b border-zinc-800/60 bg-zinc-950/20 min-h-[120px]" />;
                                  }
                                  
                                  const d = String(dia.getDate()).padStart(2, '0');
                                  const m = String(dia.getMonth() + 1).padStart(2, '0');
                                  const y = dia.getFullYear();
                                  const dateStr = `${d}/${m}/${y}`;
                                  
                                  const diaSemana = dia.getDay();
                                  const isSaturday = diaSemana === 6;
                                  const isToday = new Date().toDateString() === dia.toDateString();
                                  
                                  // Filtra escalas para o dia
                                  const entriesDia = escalaGerada.filter(e => e.data === dateStr);
                                  const atletasDia = entriesDia.filter(e => e.categoria === "Atleta");
                                  const barrigasDia = entriesDia.filter(e => e.categoria === "Barriga Branca");
                                  
                                  return (
                                    <div 
                                      key={dateStr} 
                                      className={`border-r border-b border-zinc-800/60 p-1.5 min-h-[120px] flex flex-col justify-between transition-colors ${
                                        isToday ? "bg-emerald-500/5 ring-1 ring-emerald-500/30 ring-inset" : ""
                                      } ${
                                        isSaturday ? "bg-zinc-900/40" : ""
                                      }`}
                                    >
                                      <div className="flex justify-between items-center mb-1">
                                        <span className={`text-[10px] font-bold ${
                                          isToday 
                                            ? "bg-emerald-500 text-zinc-950 px-1 rounded-full text-center min-w-[16px] h-4 flex items-center justify-center font-black" 
                                            : isSaturday 
                                            ? "text-zinc-600" 
                                            : "text-zinc-400"
                                        }`}>
                                          {dia.getDate()}
                                        </span>
                                        
                                        {isSaturday && (
                                          <span className="text-[8px] font-bold text-zinc-600 bg-zinc-950 border border-zinc-800 px-1 rounded">
                                            Folga
                                          </span>
                                        )}
                                      </div>

                                      {/* Lista de nomes no dia */}
                                      <div className="flex-grow flex flex-col gap-0.5 justify-start overflow-hidden">
                                        {atletasDia.map((e, i) => {
                                          const idxOrig = escalaGerada.indexOf(e);
                                          const isSelectedForSwap = selecionadoParaTroca !== null && selecionadoParaTroca.index === idxOrig;
                                          const isMatch = filtroNome && e.integrante.toLowerCase().includes(filtroNome.toLowerCase());
                                          return (
                                            <div 
                                              key={`atleta-${i}`} 
                                              onClick={(event) => {
                                                event.stopPropagation();
                                                if (selecionadoParaTroca === null) {
                                                  setSelecionadoParaTroca({
                                                    index: idxOrig,
                                                    integrante: e.integrante,
                                                    data: e.data,
                                                    categoria: e.categoria
                                                  });
                                                } else if (selecionadoParaTroca.index === idxOrig) {
                                                  setSelecionadoParaTroca(null);
                                                } else {
                                                  handleSwapShifts(selecionadoParaTroca.index, idxOrig);
                                                }
                                              }}
                                              className={`text-[9px] px-1 py-0.5 rounded truncate font-medium leading-none transition-all cursor-pointer hover:bg-indigo-500/30 active:scale-95 ${
                                                isSelectedForSwap
                                                  ? "bg-emerald-500 text-zinc-950 font-bold shadow-[0_0_12px_rgba(16,185,129,0.6)] animate-pulse"
                                                  : selecionadoParaTroca !== null
                                                  ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20"
                                                  : isMatch
                                                  ? "bg-emerald-500 text-zinc-950 font-bold shadow-[0_0_8px_rgba(16,185,129,0.4)]" 
                                                  : "bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                                              }`}
                                              title={`${e.integrante} (Atleta) - Clique para trocar`}
                                            >
                                              {e.integrante}
                                            </div>
                                          );
                                        })}
                                        {barrigasDia.map((e, i) => {
                                          const idxOrig = escalaGerada.indexOf(e);
                                          const isSelectedForSwap = selecionadoParaTroca !== null && selecionadoParaTroca.index === idxOrig;
                                          const isMatch = filtroNome && e.integrante.toLowerCase().includes(filtroNome.toLowerCase());
                                          return (
                                            <div 
                                              key={`barriga-${i}`} 
                                              onClick={(event) => {
                                                event.stopPropagation();
                                                if (selecionadoParaTroca === null) {
                                                  setSelecionadoParaTroca({
                                                    index: idxOrig,
                                                    integrante: e.integrante,
                                                    data: e.data,
                                                    categoria: e.categoria
                                                  });
                                                } else if (selecionadoParaTroca.index === idxOrig) {
                                                  setSelecionadoParaTroca(null);
                                                } else {
                                                  handleSwapShifts(selecionadoParaTroca.index, idxOrig);
                                                }
                                              }}
                                              className={`text-[9px] px-1 py-0.5 rounded truncate font-medium leading-none transition-all cursor-pointer hover:bg-amber-500/30 active:scale-95 ${
                                                isSelectedForSwap
                                                  ? "bg-emerald-500 text-zinc-950 font-bold shadow-[0_0_12px_rgba(16,185,129,0.6)] animate-pulse"
                                                  : selecionadoParaTroca !== null
                                                  ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20"
                                                  : isMatch
                                                  ? "bg-emerald-500 text-zinc-950 font-bold shadow-[0_0_8px_rgba(16,185,129,0.4)]" 
                                                  : "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                                              }`}
                                              title={`${e.integrante} (Barriga Branca) - Clique para trocar`}
                                            >
                                              {e.integrante}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

              {/* TAB 2: GERENCIAR MILITARES */}
            <TabsContent value="militares" className="flex-grow flex flex-col focus-visible:outline-none animate-in fade-in duration-200">
              
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-bold text-zinc-200 font-sans">Efetivo do Pelotão</h2>
                  <p className="text-[11px] text-zinc-500">Adicione, edite e remova os militares do pelotão com informações de contato.</p>
                </div>
                
                <Button 
                  onClick={() => {
                    setFormMilitar({
                      nome: "",
                      categoria: "Atleta",
                      numero: "",
                      email: "",
                      isEditing: false
                    });
                    setIsFormOpen(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold text-xs gap-1.5 cursor-pointer shadow-lg shadow-emerald-950/20"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  Cadastrar Militar
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-grow">
                
                {/* Atletas */}
                <Card className="border-zinc-800/80 bg-zinc-900/30 backdrop-blur-xl flex flex-col">
                  <CardHeader className="pb-3 border-b border-zinc-800/50 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
                        Atletas 
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          atletas.length === 8 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
                        }`}>
                          {atletas.length}/8
                        </span>
                      </CardTitle>
                      <CardDescription className="text-zinc-500 text-[11px]">Devem ser exatamente 8 no total</CardDescription>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pt-4 flex-grow flex flex-col">
                    {/* List */}
                    <div className="border border-zinc-800/60 rounded-lg overflow-hidden flex-grow max-h-[350px] overflow-y-auto">
                      <Table>
                        <TableBody>
                          {atletas.map((nome, idx) => (
                            <TableRow key={idx} className="border-b border-zinc-800 hover:bg-zinc-900/40">
                              <TableCell className="py-2.5 text-zinc-300 text-xs font-mono w-8">{idx + 1}</TableCell>
                              <TableCell className="py-2.5 text-zinc-300 text-xs">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-bold text-zinc-100">{nome}</span>
                                  {(militaresDetalhes[nome]?.numero || militaresDetalhes[nome]?.email) && (
                                    <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-zinc-500 font-sans">
                                      {militaresDetalhes[nome]?.numero && (
                                        <span className="flex items-center gap-1">
                                          <Phone className="w-2.5 h-2.5 text-zinc-600" />
                                          {militaresDetalhes[nome].numero}
                                        </span>
                                      )}
                                      {militaresDetalhes[nome]?.email && (
                                        <span className="flex items-center gap-1">
                                          <Mail className="w-2.5 h-2.5 text-zinc-600" />
                                          {militaresDetalhes[nome].email}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="py-2.5 text-right">
                                <div className="inline-flex gap-1">
                                  <Button 
                                    size="icon-xs" 
                                    variant="ghost" 
                                    onClick={() => {
                                      const det = militaresDetalhes[nome] || {};
                                      setFormMilitar({
                                        nome,
                                        categoria: "Atleta",
                                        numero: det.numero || "",
                                        email: det.email || "",
                                        isEditing: true,
                                        oldNome: nome,
                                        oldCategoria: "Atleta"
                                      });
                                      setIsFormOpen(true);
                                    }}
                                    className="text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                  <Button 
                                    size="icon-xs" 
                                    variant="ghost" 
                                    onClick={() => handleRemoveAtleta(idx)}
                                    className="text-zinc-500 hover:text-red-400 hover:bg-red-950/20 cursor-pointer"
                                  >
                                    <Trash className="w-3 h-3" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {atletas.length !== 8 && (
                      <div className="mt-4 p-3 bg-red-950/20 border border-red-900/30 rounded-lg text-red-400 text-xs flex gap-2 items-start">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[11px]">Quantidade inválida</p>
                          <p className="text-[10px] text-zinc-400">A escala exige exatamente **8 atletas** para alternância justa dia sim, dia não.</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Barrigas Brancas */}
                <Card className="border-zinc-800/80 bg-zinc-900/30 backdrop-blur-xl flex flex-col">
                  <CardHeader className="pb-3 border-b border-zinc-800/50 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
                        Barrigas Brancas
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          barrigas.length === 16 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
                        }`}>
                          {barrigas.length}/16
                        </span>
                      </CardTitle>
                      <CardDescription className="text-zinc-500 text-[11px]">Devem ser exatamente 16 no total</CardDescription>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pt-4 flex-grow flex flex-col">
                    {/* List */}
                    <div className="border border-zinc-800/60 rounded-lg overflow-hidden flex-grow max-h-[350px] overflow-y-auto">
                      <Table>
                        <TableBody>
                          {barrigas.map((nome, idx) => (
                            <TableRow key={idx} className="border-b border-zinc-800 hover:bg-zinc-900/40">
                              <TableCell className="py-2.5 text-zinc-300 text-xs font-mono w-8">{idx + 1}</TableCell>
                              <TableCell className="py-2.5 text-zinc-300 text-xs">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-bold text-zinc-100">{nome}</span>
                                  {(militaresDetalhes[nome]?.numero || militaresDetalhes[nome]?.email) && (
                                    <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-zinc-500 font-sans">
                                      {militaresDetalhes[nome]?.numero && (
                                        <span className="flex items-center gap-1">
                                          <Phone className="w-2.5 h-2.5 text-zinc-600" />
                                          {militaresDetalhes[nome].numero}
                                        </span>
                                      )}
                                      {militaresDetalhes[nome]?.email && (
                                        <span className="flex items-center gap-1">
                                          <Mail className="w-2.5 h-2.5 text-zinc-600" />
                                          {militaresDetalhes[nome].email}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="py-2.5 text-right">
                                <div className="inline-flex gap-1">
                                  <Button 
                                    size="icon-xs" 
                                    variant="ghost" 
                                    onClick={() => {
                                      const det = militaresDetalhes[nome] || {};
                                      setFormMilitar({
                                        nome,
                                        categoria: "Barriga Branca",
                                        numero: det.numero || "",
                                        email: det.email || "",
                                        isEditing: true,
                                        oldNome: nome,
                                        oldCategoria: "Barriga Branca"
                                      });
                                      setIsFormOpen(true);
                                    }}
                                    className="text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                  <Button 
                                    size="icon-xs" 
                                    variant="ghost" 
                                    onClick={() => handleRemoveBarriga(idx)}
                                    className="text-zinc-500 hover:text-red-400 hover:bg-red-950/20 cursor-pointer"
                                  >
                                    <Trash className="w-3 h-3" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {barrigas.length !== 16 && (
                      <div className="mt-4 p-3 bg-red-950/20 border border-red-900/30 rounded-lg text-red-400 text-xs flex gap-2 items-start">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[11px]">Quantidade inválida</p>
                          <p className="text-[10px] text-zinc-400">A escala exige exatamente **16 barrigas brancas** para rotação justa de 4 em 4 dias.</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

              </div>

              {/* Modal de Cadastro / Edição de Militar */}
              <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 max-w-sm font-sans">
                  <DialogHeader>
                    <DialogTitle className="text-zinc-200 font-bold">
                      {formMilitar.isEditing ? "Editar Militar" : "Cadastrar Novo Militar"}
                    </DialogTitle>
                    <DialogDescription className="text-zinc-500 text-xs">
                      Insira as informações do militar abaixo.
                    </DialogDescription>
                  </DialogHeader>

                  <form onSubmit={handleSaveMilitar} className="space-y-4 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="militar-nome" className="text-zinc-400 text-xs font-semibold">Nome</Label>
                      <Input
                        id="militar-nome"
                        placeholder="Ex: Thales, Lobao, Zidane..."
                        value={formMilitar.nome}
                        onChange={(e) => setFormMilitar({ ...formMilitar, nome: e.target.value })}
                        className="bg-zinc-950 border-zinc-800 text-zinc-300 text-xs focus-visible:ring-emerald-500/20"
                        autoFocus
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="militar-categoria" className="text-zinc-400 text-xs font-semibold">Categoria</Label>
                      <select
                        id="militar-categoria"
                        value={formMilitar.categoria}
                        disabled={formMilitar.isEditing}
                        onChange={(e) => setFormMilitar({ ...formMilitar, categoria: e.target.value as "Atleta" | "Barriga Branca" })}
                        className="flex h-9 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1 text-xs text-zinc-300 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <option value="Atleta">Atleta</option>
                        <option value="Barriga Branca">Barriga Branca</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="militar-numero" className="text-zinc-400 text-xs font-semibold">Número / Telefone</Label>
                      <Input
                        id="militar-numero"
                        placeholder="Ex: (11) 99999-9999"
                        value={formMilitar.numero}
                        onChange={(e) => setFormMilitar({ ...formMilitar, numero: e.target.value })}
                        className="bg-zinc-950 border-zinc-800 text-zinc-300 text-xs focus-visible:ring-emerald-500/20"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="militar-email" className="text-zinc-400 text-xs font-semibold">E-mail</Label>
                      <Input
                        id="militar-email"
                        type="email"
                        placeholder="Ex: militar@eb.mil.br"
                        value={formMilitar.email}
                        onChange={(e) => setFormMilitar({ ...formMilitar, email: e.target.value })}
                        className="bg-zinc-950 border-zinc-800 text-zinc-300 text-xs focus-visible:ring-emerald-500/20"
                      />
                    </div>

                    <DialogFooter className="pt-2 flex gap-2 justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setIsFormOpen(false)}
                        className="text-zinc-400 hover:text-zinc-200 text-xs border border-zinc-800 hover:bg-zinc-800 cursor-pointer"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold text-xs cursor-pointer"
                      >
                        Salvar
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </TabsContent>

            {/* TAB 3: GRUPOS SORTEADOS */}
            <TabsContent value="grupos" className="flex-grow flex flex-col focus-visible:outline-none">
              
              <Card className="border-zinc-800/80 bg-zinc-900/30 backdrop-blur-xl flex-grow">
                <CardHeader className="pb-3 border-b border-zinc-800/50">
                  <CardTitle className="text-base font-bold text-zinc-200">Composição Atual de Grupos</CardTitle>
                  <CardDescription className="text-zinc-500 text-xs">
                    Estes são os grupos formados por sorteio contidos em cache.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {/* Atletas */}
                  <div>
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3">Atletas (Alternam a cada dia)</h3>
                    {escalaEstado.grupos_atletas && escalaEstado.grupos_atletas.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {escalaEstado.grupos_atletas.map((grupo, idx) => (
                          <div key={idx} className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block mb-2 bg-indigo-950/40 border border-indigo-900/30 px-2 py-0.5 rounded w-max">
                              Grupo {idx === 0 ? "A" : "B"}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {grupo.map((n, i) => (
                                <span key={i} className="text-xs bg-zinc-950 border border-zinc-800 text-zinc-300 px-2 py-1 rounded">
                                  {n}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-zinc-600 text-xs italic">Nenhum grupo de atletas sorteado ainda.</p>
                    )}
                  </div>

                  {/* Barrigas */}
                  <div>
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3">Barrigas Brancas (Trabalham a cada 4 dias)</h3>
                    {escalaEstado.grupos_barrigas && escalaEstado.grupos_barrigas.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {escalaEstado.grupos_barrigas.map((grupo, idx) => (
                          <div key={idx} className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl">
                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-2 bg-amber-950/40 border border-amber-900/30 px-2 py-0.5 rounded w-max">
                              Grupo {String.fromCharCode(65 + idx)}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {grupo.map((n, i) => (
                                <span key={i} className="text-xs bg-zinc-950 border border-zinc-800 text-zinc-300 px-2 py-1 rounded">
                                  {n}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-zinc-600 text-xs italic">Nenhum grupo de barrigas brancas sorteado ainda.</p>
                    )}
                  </div>

                  {/* Observação informativa */}
                  <div className="p-4 bg-zinc-900/10 border border-zinc-800 rounded-lg text-xs text-zinc-500 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-emerald-500/60 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      A aleatorização é fixada na primeira geração para garantir consistência. Ela garante que a folga
                      permanece justa para todos, sem o risco de sorteios subsequentes causarem turnos seguidos para os mesmos militares.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

          </Tabs>
        </div>

      </main>
      
      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto px-4 mt-8 pt-4 border-t border-zinc-900 text-center text-xs text-zinc-600 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© {new Date().getFullYear()} Pelotão Bernardo. Todos os direitos reservados.</span>
        <span className="font-mono text-[10px] text-zinc-700">Versão Web 1.0.0 (FastAPI-ready Core)</span>
      </footer>

    </div>
  );
}
