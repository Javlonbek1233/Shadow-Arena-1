import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { io, Socket } from 'socket.io-client';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Sword, 
  Shield, 
  Zap, 
  MessageSquare, 
  Trophy, 
  Settings, 
  LogOut,
  Target,
  ChevronRight
} from 'lucide-react';
import GameScene from './game/GameScene';

// --- Types ---
interface Player {
  id: string;
  displayName: string;
  score: number;
  hp: number;
  level: number;
  avatarUrl?: string;
}

interface ChatMessage {
  id: number;
  sender: string;
  text: string;
}

export default function App() {
  const gameRef = useRef<HTMLDivElement>(null);
  const phaserGame = useRef<Phaser.Game | null>(null);
  const socketRef = useRef<Socket | null>(null);
  
  const [player, setLocalPlayer] = useState<Player | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [isMatchmaking, setIsMatchmaking] = useState(false);
  const [view, setView] = useState<'lobby' | 'game'>('lobby');

  useEffect(() => {
    // Socket initialization
    const socket = io(window.location.origin);
    socketRef.current = socket;

    socket.on('lobby-joined', (data: Player) => {
      setLocalPlayer(data);
    });

    socket.on('player-updated', (allPlayers: Player[]) => {
      setPlayers(allPlayers);
    });

    socket.on('chat-message', (msg: ChatMessage) => {
      setChat(prev => [...prev.slice(-19), msg]);
    });

    socket.on('leaderboard-update', (data: any) => {
      // Handle leaderboard if needed separate from players list
    });

    // Auto-join for demo
    socket.emit('join-lobby', { displayName: 'VEX-01', level: 42 });

    return () => {
      socket.disconnect();
      phaserGame.current?.destroy(true);
    };
  }, []);

  const startGame = () => {
    setIsMatchmaking(true);
    setTimeout(() => {
      setView('game');
      setIsMatchmaking(false);
      
      const config: Phaser.Types.Core.GameConfig = {
        type: Phaser.AUTO,
        parent: gameRef.current!,
        width: 800,
        height: 600,
        backgroundColor: '#050507',
        pixelArt: true,
        scene: [GameScene],
        physics: {
          default: 'arcade',
          arcade: { debug: false }
        }
      };

      phaserGame.current = new Phaser.Game(config);
      phaserGame.current.scene.start('GameScene', { socket: socketRef.current });
    }, 2000);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      socketRef.current?.emit('chat-message', message);
      setMessage('');
    }
  };

  return (
    <div className="h-screen w-full bg-cyber-black text-white font-sans overflow-hidden flex flex-col relative">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#1a0b2e_0%,#050507_100%)] opacity-50 pointer-events-none"></div>

      {/* Header */}
      <header className="h-16 w-full flex items-center justify-between px-6 bg-black/60 border-b border-neon-blue/30 backdrop-blur-xl z-20">
        <div className="flex items-center gap-8">
          <div className="text-2xl font-black tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-pink">
            SHADOW ARENA
          </div>
          <nav className="flex gap-6">
            <span className="nav-link nav-link-active">DASHBOARD</span>
            <span className="nav-link">ARMORY</span>
            <span className="nav-link">MARKET</span>
            <span className="nav-link">REPLAYS</span>
          </nav>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <div className="text-[10px] text-gray-500 uppercase tracking-widest leading-none mb-1">Season 04 • Cyber-Hunt</div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="text-neon-blue font-mono text-sm">14,250</span>
                <span className="text-[10px] text-neon-blue/70 font-bold">₡</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-neon-pink font-mono text-sm">820</span>
                <span className="text-[10px] text-neon-pink/70 font-bold">⬢</span>
              </div>
            </div>
          </div>
          <div className="h-10 w-10 rounded-lg border border-neon-blue/30 bg-neon-blue/10 p-0.5">
             <div className="w-full h-full bg-gradient-to-br from-cyan-400 to-blue-600 rounded-md"></div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full flex gap-4 p-4 z-10 overflow-hidden">
        
        {/* Left Sidebar */}
        <aside className="w-64 flex flex-col gap-4">
          <div className="flex-1 glass rounded-xl p-4 flex flex-col">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-neon-blue font-bold mb-4 flex items-center gap-2">
              <Target size={10} /> Combat Protocols
            </h3>
            
            <button 
              onClick={startGame}
              disabled={isMatchmaking || view === 'game'}
              className={`w-full py-4 rounded-lg font-black tracking-[0.2em] transition-all flex items-center justify-center gap-2 mb-4
                ${isMatchmaking ? 'bg-white/10 text-gray-500' : 'bg-gradient-to-r from-neon-blue to-blue-600 text-black hover:brightness-110 active:scale-95 shadow-[0_0_20px_rgba(0,243,255,0.3)]'}
              `}
            >
              {isMatchmaking ? (
                <span className="flex items-center gap-2">
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                    <Zap size={14} />
                  </motion.div>
                  SYNCING...
                </span>
              ) : (
                'ENTER ARENA'
              )}
            </button>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-[11px] font-mono border-b border-white/5 pb-1.5">
                <span className="text-gray-500 uppercase tracking-tighter">Region</span>
                <span className="text-white">NEO-TOKYO <span className="text-green-500 font-bold">(9ms)</span></span>
              </div>
              <div className="flex justify-between text-[11px] font-mono border-b border-white/5 pb-1.5">
                <span className="text-gray-500 uppercase tracking-tighter">Mode</span>
                <span className="text-white">RANKED SOLO</span>
              </div>
            </div>

            <h3 className="text-[10px] uppercase tracking-[0.2em] text-gray-400 font-bold mb-4 flex items-center gap-2">
              <Users size={10} /> Tactical Comms
            </h3>
            <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar">
              {players.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${p.id === socketRef.current?.id ? 'bg-neon-blue' : 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]'}`}></div>
                  <span className={`text-sm font-medium ${p.id === socketRef.current?.id ? 'text-neon-blue' : 'text-gray-300'}`}>{p.displayName}</span>
                  <span className="ml-auto text-[10px] text-gray-600 font-mono">LOBBY</span>
                </div>
              ))}
              {players.length < 5 && Array.from({ length: 5 - players.length }).map((_, i) => (
                <div key={`ghost-${i}`} className="flex items-center gap-3 opacity-30 grayscale">
                  <div className="w-2 h-2 rounded-full bg-gray-600"></div>
                  <span className="text-sm font-medium text-gray-500 italic">User_Searching...</span>
                </div>
              ))}
            </div>
          </div>

          <div className="h-28 bg-gradient-to-br from-neon-pink/10 to-transparent border border-neon-pink/20 rounded-xl p-4">
            <div className="text-[9px] text-neon-pink font-black uppercase tracking-[0.2em] mb-1">Daily Protocol</div>
            <div className="text-sm font-bold tracking-tight mb-2">Deal 50,000 Crit Damage</div>
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: '75%' }}
                className="bg-neon-pink h-full shadow-[0_0_10px_rgba(255,0,85,0.5)]"
              ></motion.div>
            </div>
            <div className="flex justify-between mt-1 text-[10px] font-mono text-gray-500">
              <span>37,500 / 50,000</span>
              <span className="text-neon-pink">75%</span>
            </div>
          </div>
        </aside>

        {/* Center: Game Area */}
        <section className="flex-1 flex flex-col relative glass rounded-xl overflow-hidden border-neon-blue/10">
          <AnimatePresence mode="wait">
            {view === 'lobby' ? (
              <motion.div 
                key="lobby-view"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="flex-1 flex flex-col items-center justify-center relative overflow-hidden"
              >
                {/* Visual Accent */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-neon-blue/5 rounded-full blur-[120px] pointer-events-none"></div>
                
                {/* Character Projection */}
                <div className="relative z-10">
                  <div className="w-56 h-[400px] bg-gradient-to-b from-neon-blue/10 via-neon-blue/5 to-transparent border-x border-t border-neon-blue/20 rounded-t-[100px] flex items-center justify-center relative backdrop-blur-sm">
                    {/* Abstract Character */}
                    <motion.div 
                      animate={{ y: [0, -10, 0] }}
                      transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                      className="w-24 h-48 bg-black/80 rounded-full border-2 border-neon-blue shadow-[0_0_30px_rgba(0,243,255,0.2)] flex flex-col items-center pt-8 overflow-hidden relative"
                    >
                      <div className="w-10 h-1.5 bg-neon-blue/50 rounded-full mb-6 blur-[1px]"></div>
                      <div className="w-16 h-16 rounded-full border border-white/10 bg-white/5 flex items-center justify-center group">
                        <motion.div 
                           animate={{ scale: [1, 1.2, 1] }}
                           transition={{ repeat: Infinity, duration: 2 }}
                           className="w-8 h-8 rounded-full bg-neon-blue/20 flex items-center justify-center"
                        >
                           <Sword size={16} className="text-neon-blue" />
                        </motion.div>
                      </div>
                      
                      {/* Scanline Effect */}
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-blue/5 to-transparent h-4 w-full animate-scan"></div>
                    </motion.div>
                  </div>
                  
                  <div className="text-center mt-8 relative">
                    <h2 className="text-5xl font-black italic tracking-tighter mb-2">VEX-01 <span className="text-neon-blue text-2xl font-bold font-display not-italic">LETHAL</span></h2>
                    <p className="text-[10px] text-gray-500 tracking-[0.4em] font-mono font-bold uppercase">Infiltration Specialist • MK-IV</p>
                  </div>
                </div>

                {/* Status Pills */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4">
                  <div className="bg-black/80 border border-white/5 px-4 py-2 rounded-full flex items-center gap-2 backdrop-blur-md">
                    <Sword size={12} className="text-neon-blue" />
                    <span className="text-[10px] font-mono tracking-widest text-gray-400">DMG: <span className="text-white font-bold italic">742</span></span>
                  </div>
                  <div className="bg-black/80 border border-white/5 px-4 py-2 rounded-full flex items-center gap-2 backdrop-blur-md">
                    <Shield size={12} className="text-neon-pink" />
                    <span className="text-[10px] font-mono tracking-widest text-gray-400">DEF: <span className="text-white font-bold italic">120</span></span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="game-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 w-full h-full relative"
              >
                <div ref={gameRef} className="w-full h-full" />
                
                {/* In-game Overlay */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-6 py-2 bg-black/60 border border-white/10 rounded-full flex items-center gap-8 backdrop-blur-md">
                   <div className="flex flex-col items-center">
                     <span className="text-[8px] text-gray-500 font-black tracking-widest">SCORE</span>
                     <span className="text-xl font-black italic text-neon-blue">{player?.score || 0}</span>
                   </div>
                   <div className="h-6 w-[1px] bg-white/10"></div>
                   <div className="flex flex-col items-center">
                     <span className="text-[8px] text-gray-500 font-black tracking-widest">HEALTH</span>
                     <div className="w-24 h-2 bg-white/10 rounded-full mt-1 overflow-hidden">
                        <div className="bg-neon-blue h-full" style={{ width: `${player?.hp || 100}%` }}></div>
                     </div>
                   </div>
                </div>

                <div className="absolute bottom-6 right-6 flex flex-col gap-3">
                   <div className="p-3 glass rounded-xl flex items-center gap-4">
                      <div className="w-10 h-10 border border-neon-blue/30 rounded-lg flex items-center justify-center bg-neon-blue/10">
                        <Shield className="text-neon-blue" size={20} />
                      </div>
                      <div className="w-10 h-10 border border-white/10 rounded-lg flex items-center justify-center bg-white/5">
                        <Sword className="text-gray-500" size={20} />
                      </div>
                      <div className="w-10 h-10 border border-neon-pink/30 rounded-lg flex items-center justify-center bg-neon-pink/10">
                        <Zap className="text-neon-pink" size={20} />
                      </div>
                   </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Right Sidebar */}
        <aside className="w-80 flex flex-col gap-4">
          <div className="h-[320px] glass rounded-xl p-5 flex flex-col">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-neon-purple font-black mb-4 flex items-center gap-2">
              <Trophy size={10} /> Top Seekers
            </h3>
            <div className="space-y-2 flex-1 overflow-y-auto no-scrollbar">
              {[
                { name: 'K1LL_SWITCH', score: '9,200', rank: '01' },
                { name: 'Rogue.Ai', score: '8,850', rank: '02' },
                { name: 'D4RK_W4VE', score: '8,400', rank: '03' },
                { name: 'Void_Walker', score: '7,120', rank: '04' },
                { name: 'Neon_Samurai', score: '6,450', rank: '05' },
              ].map((h, i) => (
                <div key={i} className={`flex items-center gap-3 p-2.5 rounded-lg border border-transparent transition-colors hover:bg-white/5 ${i === 0 ? 'bg-white/5 border-l-2 border-neon-purple' : ''}`}>
                  <span className={`font-mono text-xs ${i === 0 ? 'text-neon-purple font-bold' : 'text-gray-600'}`}>{h.rank}</span>
                  <span className="text-sm font-semibold tracking-tight">{h.name}</span>
                  <span className="ml-auto font-mono text-[10px] text-gray-500">{h.score} <span className="text-[8px] text-gray-700">XP</span></span>
                </div>
              ))}
              <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-3 p-2 border rounded-lg border-neon-blue/20 bg-neon-blue/5">
                <span className="font-mono text-xs text-neon-blue">142</span>
                <span className="text-sm font-semibold">YOU (VEX-01)</span>
                <span className="ml-auto font-mono text-[10px]">4,820 <span className="text-[8px]">XP</span></span>
              </div>
            </div>
          </div>
          
          <div className="flex-1 glass rounded-xl flex flex-col overflow-hidden">
            <div className="bg-white/5 px-4 py-2 border-b border-white/5 text-[10px] font-black tracking-[0.2em] flex justify-between items-center bg-black/40">
              <span className="flex items-center gap-2"><MessageSquare size={10} /> GLOBAL_LINK</span>
              <span className="text-green-500 underline flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div> LIVE
              </span>
            </div>
            <div className="flex-1 p-4 space-y-4 overflow-y-auto no-scrollbar flex flex-col-reverse text-[12px]">
              {chat.slice().reverse().map(m => (
                <div key={m.id} className="animate-in slide-in-from-left-2 duration-300">
                  <span className={`${m.sender === 'SYSTEM' ? 'text-neon-blue' : m.sender === 'VEX-01' ? 'text-neon-pink' : 'text-gray-400'} font-black italic uppercase mr-2 text-[10px]`}>
                    {m.sender}:
                  </span> 
                  <span className="text-gray-100 font-medium tracking-tight whitespace-pre-wrap">{m.text}</span>
                </div>
              ))}
              <div className="opacity-40 text-[10px] font-mono italic tracking-tighter">Connecting to encrypted channel... done.</div>
            </div>
            
            <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 bg-black/20">
              <div className="relative group">
                <input 
                  type="text" 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Broadcast message..." 
                  className="bg-white/5 w-full text-xs outline-none px-4 py-2.5 rounded-lg border border-white/5 focus:border-neon-blue/50 transition-all placeholder:text-gray-600"
                />
                <button type="submit" className="absolute right-2 top-1.5 w-6 h-6 rounded bg-white/10 hover:bg-neon-blue hover:text-black transition-all flex items-center justify-center text-[10px] font-bold">
                  <ChevronRight size={14} />
                </button>
              </div>
            </form>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="h-10 w-full bg-black/80 flex items-center px-6 gap-6 text-[10px] font-mono border-t border-white/5 z-20">
        <div className="flex items-center gap-2 group cursor-help">
          <span className="text-gray-500 font-bold">LVL</span>
          <span className="text-neon-blue text-base font-black italic tracking-tighter leading-none group-hover:drop-shadow-[0_0_5px_#00f3ff]">42</span>
        </div>
        <div className="flex-1 h-2 bg-white/5 rounded-full relative overflow-hidden border border-white/5">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: '65%' }}
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-transparent via-neon-blue/50 to-neon-blue w-[65%] shadow-[0_0_15px_rgba(0,243,255,0.4)]"
          ></motion.div>
        </div>
        <div className="flex items-center gap-6 text-gray-500 uppercase font-black tracking-widest text-[9px]">
          <span className="hidden md:inline">3,420 / 5,000 XP TO NEXT TIER</span>
          <div className="flex gap-1.5">
            <div className="w-1.5 h-3 bg-neon-blue shadow-[0_0_4px_#00f3ff]"></div>
            <div className="w-1.5 h-3 bg-neon-blue shadow-[0_0_4px_#00f3ff]"></div>
            <div className="w-1.5 h-3 bg-neon-blue shadow-[0_0_4px_#00f3ff]"></div>
            <div className="w-1.5 h-3 bg-white/10"></div>
            <div className="w-1.5 h-3 bg-white/10"></div>
          </div>
        </div>
      </footer>

      {/* Background Decals */}
      <div className="absolute top-24 right-12 text-[100px] font-black italic text-white/[0.01] select-none pointer-events-none tracking-tighter leading-none">
        S.04
      </div>
    </div>
  );
}
