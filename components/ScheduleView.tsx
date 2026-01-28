
import React, { useState, useEffect, useRef } from 'react';
import { Clock, Plus, Trash2, Edit3, X, Save, Zap, ChevronRight } from 'lucide-react';
import { AppState, ScheduleEvent } from '../types';

interface ScheduleViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
  onSync: () => void;
  isMinimalist?: boolean;
}

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const HOURS = Array.from({ length: 24 }, (_, i) => i); // 00:00 to 23:00

// Configuração Visual
const PIXELS_PER_HOUR = 80; 
const PIXELS_PER_MINUTE = PIXELS_PER_HOUR / 60; 
const TOTAL_HEIGHT = HOURS.length * PIXELS_PER_HOUR;
const HEADER_HEIGHT_CLASS = "h-12"; // Altura fixa para alinhamento (48px)

const ScheduleView: React.FC<ScheduleViewProps> = ({ state, updateState, theme, t, onSync, isMinimalist: propIsMinimalist }) => {
  const isLight = theme === 'light';
  const isMinimalist = propIsMinimalist ?? state.settings.isMinimalistMode;
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  
  const [selectedDayMobile, setSelectedDayMobile] = useState(new Date().getDay());
  const [editingEvent, setEditingEvent] = useState<Partial<ScheduleEvent> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [currentTimeOffset, setCurrentTimeOffset] = useState(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const events = state.detailedSchedule || [];

  // Update current time line every minute
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const minutes = (now.getHours() * 60) + now.getMinutes();
      setCurrentTimeOffset(minutes * PIXELS_PER_MINUTE);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    
    // Auto-scroll to current time on mount
    setTimeout(() => {
        if(containerRef.current) {
            const scrollPos = (new Date().getHours() * 60 * PIXELS_PER_MINUTE) - 150;
            containerRef.current.scrollTop = Math.max(0, scrollPos);
        }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  // --- DRAG AND DROP ---
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = "move";
    // Defer setting state to avoid removing the element from DOM immediately which cancels drag in some browsers
    setTimeout(() => setDraggingId(id), 0);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); 
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, dayIndex: number, hour: number) => {
    e.preventDefault();
    const eventId = e.dataTransfer.getData('text/plain');
    if (!eventId) return;

    const event = events.find(ev => ev.id === eventId);
    if (!event) {
        setDraggingId(null);
        return;
    }

    // Calculate duration
    const startH = parseInt(event.startTime.split(':')[0]);
    const startM = parseInt(event.startTime.split(':')[1]);
    const endH = parseInt(event.endTime.split(':')[0]);
    const endM = parseInt(event.endTime.split(':')[1]);
    
    let durationMinutes = (endH * 60 + endM) - (startH * 60 + startM);
    if (durationMinutes < 0) durationMinutes += 24 * 60; // Handle overnight

    // New Start Time
    const newStartH = hour;
    const newStartM = 0; // Snap to hour for simplicity
    
    const newEndTotalM = (newStartH * 60 + newStartM) + durationMinutes;
    const newEndH = Math.floor(newEndTotalM / 60) % 24;
    const newEndM = newEndTotalM % 60;

    const newStartTime = `${newStartH.toString().padStart(2, '0')}:${newStartM.toString().padStart(2, '0')}`;
    const newEndTime = `${newEndH.toString().padStart(2, '0')}:${newEndM.toString().padStart(2, '0')}`;

    updateState(prev => ({
        ...prev,
        detailedSchedule: (prev.detailedSchedule || []).map(ev => 
            ev.id === eventId ? { ...ev, dayIndex, startTime: newStartTime, endTime: newEndTime } : ev
        )
    }));
    
    setDraggingId(null);
    setTimeout(onSync, 50);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
  };

  // --- CRUD ---
  const saveEvent = () => {
    if (!editingEvent?.startTime || !editingEvent?.endTime || editingEvent.dayIndex === undefined) {
      alert("Preencha horário e dia.");
      return;
    }
    
    if (editingEvent.type === 'study' && !editingEvent.subject) {
      alert("Selecione uma matéria.");
      return;
    }

    if (editingEvent.type === 'custom' && !editingEvent.title) {
        alert("Digite um título.");
        return;
    }

    updateState(prev => {
      const newEvents = prev.detailedSchedule ? [...prev.detailedSchedule] : [];
      
      const eventToSave: ScheduleEvent = {
        id: editingEvent.id || Date.now().toString() + Math.random(),
        dayIndex: editingEvent.dayIndex!,
        startTime: editingEvent.startTime,
        endTime: editingEvent.endTime,
        type: editingEvent.type || 'study',
        subject: editingEvent.subject,
        title: editingEvent.title,
        color: editingEvent.color
      };

      if (editingEvent.id) {
        // Edit
        const idx = newEvents.findIndex(e => e.id === editingEvent.id);
        if (idx >= 0) newEvents[idx] = eventToSave;
      } else {
        // Add
        newEvents.push(eventToSave);
      }

      return { ...prev, detailedSchedule: newEvents };
    });
    
    setTimeout(onSync, 50); 
    
    setShowModal(false);
    setEditingEvent(null);
  };

  const deleteEvent = (id: string) => {
    updateState(prev => ({
      ...prev,
      detailedSchedule: (prev.detailedSchedule || []).filter(e => e.id !== id)
    }));
    setTimeout(onSync, 50);
    setShowModal(false);
  };

  const openNewEvent = (dayIndex: number, hour?: number) => {
    const currentHour = hour !== undefined ? hour : new Date().getHours();
    const start = `${currentHour.toString().padStart(2, '0')}:00`;
    const end = `${((currentHour+1)%24).toString().padStart(2, '0')}:00`;
    
    setEditingEvent({
      dayIndex,
      startTime: start,
      endTime: end,
      type: 'study',
      subject: state.subjects[0] || ''
    });
    setShowModal(true);
  };

  const openEditEvent = (event: ScheduleEvent) => {
    setEditingEvent({ ...event });
    setShowModal(true);
  };

  // --- RENDER HELPERS ---
  const getEventStyle = (event: ScheduleEvent) => {
    const startHour = parseInt(event.startTime.split(':')[0]);
    const startMin = parseInt(event.startTime.split(':')[1]);
    const endHour = parseInt(event.endTime.split(':')[0]);
    const endMin = parseInt(event.endTime.split(':')[1]);

    let startMinutes = (startHour * 60) + startMin;
    let endMinutes = (endHour * 60) + endMin;
    
    if (endMinutes < startMinutes) endMinutes = 24 * 60; 

    const durationMinutes = endMinutes - startMinutes;
    const isDragging = draggingId === event.id;
    
    let background = "";
    let borderLeftColor = "";

    if (isMinimalist) {
        background = isLight ? '#f4f4f5' : '#27272a';
        borderLeftColor = isLight ? '#000' : '#fff';
    } else {
        background = event.type === 'study' 
            ? `linear-gradient(135deg, ${state.subjectColors[event.subject || ''] || primaryColor}40 0%, ${state.subjectColors[event.subject || ''] || primaryColor}20 100%)`
            : (isLight ? '#f4f4f5' : '#27272a');
        borderLeftColor = event.type === 'study' ? (state.subjectColors[event.subject || ''] || primaryColor) : (isLight ? '#d4d4d8' : '#52525b');
    }

    return {
      top: `${startMinutes * PIXELS_PER_MINUTE}px`,
      height: `${Math.max(30, durationMinutes * PIXELS_PER_MINUTE)}px`,
      background,
      borderLeft: `4px solid ${borderLeftColor}`,
      color: isLight ? '#18181b' : '#f4f4f5',
      boxShadow: `0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)`,
      opacity: isDragging ? 0.4 : 1,
      zIndex: isDragging ? 50 : 10,
      pointerEvents: draggingId ? 'none' : 'auto' // Allow drops on underlying grid
    };
  };

  const renderDayColumn = (dayIndex: number) => {
    const dayEvents = events.filter(e => e.dayIndex === dayIndex);
    const isToday = dayIndex === new Date().getDay();
    
    return (
      <div className="relative border-r border-dashed border-opacity-5 border-gray-500 w-full group/col" style={{ height: `${TOTAL_HEIGHT}px` }}>
        {/* Grid Lines (Drop Targets) */}
        {HOURS.map(h => (
          <div key={h} 
               className={`absolute w-full border-b border-dashed transition-colors ${isLight ? 'border-zinc-100 hover:bg-zinc-50' : 'border-zinc-800/50 hover:bg-white/5'}`} 
               style={{ top: `${h*PIXELS_PER_HOUR}px`, height: `${PIXELS_PER_HOUR}px` }} 
               onClick={() => openNewEvent(dayIndex, h)}
               onDragOver={handleDragOver}
               onDrop={(e) => handleDrop(e, dayIndex, h)}
          >
          </div>
        ))}

        {/* Current Time Line */}
        {isToday && (
            <div 
                className={`absolute w-full border-t-2 z-10 pointer-events-none flex items-center ${isMinimalist ? (isLight ? 'border-black' : 'border-white') : 'border-red-500'}`}
                style={{ top: `${currentTimeOffset}px` }}
            >
                <div className={`w-2 h-2 rounded-full -ml-1 ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-red-500 shadow-[0_0_8px_red]'}`}></div>
            </div>
        )}

        {/* Events */}
        {dayEvents.map(ev => {
          const style = getEventStyle(ev);
          return (
            <div 
              key={ev.id}
              draggable
              onDragStart={(e) => handleDragStart(e, ev.id)}
              onDragEnd={handleDragEnd}
              onClick={(e) => { e.stopPropagation(); openEditEvent(ev); }}
              className={`absolute left-1 right-1 rounded-lg p-2 cursor-pointer transition-all hover:scale-[1.02] hover:z-20 overflow-hidden flex flex-col justify-start backdrop-blur-sm border border-white/5 select-none`}
              style={style as React.CSSProperties}
            >
              <div className="flex justify-between items-start pointer-events-none">
                <span className="truncate font-black leading-tight text-[10px] md:text-xs pr-1">
                    {ev.type === 'study' ? ev.subject : ev.title}
                </span>
              </div>
              <span className="uppercase tracking-wider opacity-60 text-[8px] mt-0.5 font-bold pointer-events-none">
                {ev.startTime} - {ev.endTime}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="h-[calc(100vh-60px)] flex flex-col animate-fade-in -mt-4">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-4 px-4 md:px-0 shrink-0">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
            <Clock size={24} />
          </div>
          <div>
            <h1 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.cronograma}</h1>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium hidden md:block`}>
              Fluxo contínuo 24h. Arraste para mover.
            </p>
          </div>
        </div>
        <button 
          onClick={() => openNewEvent(selectedDayMobile)}
          className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg hover:scale-105 transition-all ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white`}`}
        >
          <Plus size={16} className="inline mr-2" /> Novo Bloco
        </button>
      </div>

      {/* MOBILE TABS */}
      <div className="md:hidden flex overflow-x-auto pb-4 mb-2 px-4 gap-2 shrink-0 custom-scrollbar">
        {DAYS.map((d, i) => (
          <button
            key={i}
            onClick={() => setSelectedDayMobile(i)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase whitespace-nowrap transition-all ${
              selectedDayMobile === i 
                ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-md`)
                : (isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-900 text-zinc-500')
            }`}
          >
            {d.slice(0, 3)}
          </button>
        ))}
      </div>

      {/* SCHEDULE GRID CONTAINER */}
      <div 
        ref={containerRef}
        className={`flex-1 overflow-y-auto custom-scrollbar relative rounded-3xl border shadow-2xl ${isLight ? 'bg-white border-zinc-200 shadow-zinc-200/50' : 'bg-[#0c0c0e] border-zinc-800 shadow-black/50'}`}
      >
        
        <div className="flex min-w-[600px] md:min-w-full">
          {/* Time Column */}
          <div className={`w-14 shrink-0 flex flex-col border-r ${isLight ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-900/50'} sticky left-0 z-30`}>
            {/* Header Spacer - FIXED HEIGHT & STICKY TOP to match Day Headers */}
            <div className={`${HEADER_HEIGHT_CLASS} border-b ${isLight ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-900'} sticky top-0 z-40 flex items-center justify-center`}>
               <Clock size={16} className={isLight ? 'text-zinc-400' : 'text-zinc-600'} />
            </div>
            
            {/* Time Slots */}
            {HOURS.map(h => (
              <div key={h} className="relative w-full" style={{ height: `${PIXELS_PER_HOUR}px` }}>
                <div className={`absolute right-2 text-xs font-black font-mono ${isLight ? 'text-zinc-400' : 'text-zinc-500'} ${h === 0 ? 'top-1' : 'top-0 -translate-y-1/2'}`}>
                  {h.toString().padStart(2, '0')}:00
                </div>
                <div className={`absolute top-1/2 right-2 text-[8px] font-bold font-mono opacity-30 ${isLight ? 'text-zinc-400' : 'text-zinc-600'} -translate-y-1/2`}>
                  :30
                </div>
              </div>
            ))}
          </div>

          {/* Days Columns */}
          <div className="flex-1 flex">
            {DAYS.map((dayName, idx) => (
              <div 
                key={dayName} 
                className={`flex-1 min-w-[100px] flex flex-col ${selectedDayMobile !== idx ? 'hidden md:flex' : 'flex'}`}
              >
                {/* Column Header */}
                <div className={`${HEADER_HEIGHT_CLASS} flex items-center justify-center font-black uppercase text-[10px] tracking-widest sticky top-0 z-20 border-b backdrop-blur-md ${
                  isLight 
                    ? 'bg-white/90 border-zinc-100 text-zinc-600' 
                    : 'bg-[#0c0c0e]/90 border-zinc-800 text-zinc-400'
                } ${idx === new Date().getDay() ? (isMinimalist ? (isLight ? 'text-black bg-zinc-200' : 'text-white bg-zinc-800') : (isLight ? 'text-indigo-600 bg-indigo-50/50' : 'text-indigo-400 bg-indigo-900/20')) : ''}`}>
                  {dayName}
                </div>
                
                {/* Column Content */}
                {renderDayColumn(idx)}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* EDIT MODAL */}
      {showModal && editingEvent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in relative ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <button onClick={() => setShowModal(false)} className={`absolute top-6 right-6 p-2 rounded-full ${isLight ? 'hover:bg-zinc-100' : 'hover:bg-zinc-800'}`}><X size={20}/></button>
            
            <div>
              <h3 className={`text-xl font-black mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {editingEvent.id ? 'Editar Bloco' : 'Novo Bloco'}
              </h3>
              <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">
                {DAYS[editingEvent.dayIndex || 0]}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Início</label>
                  <input type="time" value={editingEvent.startTime} onChange={e => setEditingEvent({...editingEvent, startTime: e.target.value})} className={`w-full p-3 rounded-xl font-bold border outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`} />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Fim</label>
                  <input type="time" value={editingEvent.endTime} onChange={e => setEditingEvent({...editingEvent, endTime: e.target.value})} className={`w-full p-3 rounded-xl font-bold border outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`} />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Tipo de Bloco</label>
                <div className={`flex p-1 rounded-xl border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                  <button onClick={() => setEditingEvent({...editingEvent, type: 'study'})} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${editingEvent.type === 'study' ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-md`) : 'text-zinc-500'}`}>Estudo (Foco)</button>
                  <button onClick={() => setEditingEvent({...editingEvent, type: 'custom'})} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${editingEvent.type === 'custom' ? `bg-zinc-600 text-white shadow-md` : 'text-zinc-500'}`}>Manual</button>
                </div>
              </div>

              {editingEvent.type === 'study' ? (
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Matéria</label>
                  <select 
                    value={editingEvent.subject} 
                    onChange={e => setEditingEvent({...editingEvent, subject: e.target.value})}
                    className={`w-full p-4 rounded-xl font-bold border outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`}
                  >
                    <option value="" disabled>Selecionar...</option>
                    {state.subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Título</label>
                  <input 
                    value={editingEvent.title || ''} 
                    onChange={e => setEditingEvent({...editingEvent, title: e.target.value})}
                    placeholder="Ex: Academia, Almoço..."
                    className={`w-full p-4 rounded-xl font-bold border outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-4 pt-2">
              {editingEvent.id && (
                <button onClick={() => deleteEvent(editingEvent.id!)} className={`p-4 rounded-xl border transition-all ${isLight ? 'border-zinc-200 text-zinc-400 hover:text-red-500 hover:bg-red-50' : 'border-zinc-800 text-zinc-600 hover:text-red-500 hover:bg-red-900/10'}`}>
                  <Trash2 size={20} />
                </button>
              )}
              <button onClick={saveEvent} className={`flex-1 py-4 text-white rounded-xl font-black uppercase tracking-widest shadow-lg transition-all flex items-center justify-center gap-2 ${isMinimalist ? (isLight ? 'bg-black hover:bg-zinc-800' : 'bg-white hover:bg-zinc-200 text-black') : `bg-${primaryColor}-600 hover:bg-${primaryColor}-500`}`}>
                <Save size={18} /> Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleView;
