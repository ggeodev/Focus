
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Clock, Plus, Trash2, Edit3, X, Save, Zap, ChevronRight, ListTodo, Calendar, CheckSquare, GripVertical, Eraser, StickyNote, Target, PenLine } from 'lucide-react';
import { AppState, ScheduleEvent, WeeklyLesson } from '../types';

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
const HEADER_HEIGHT_CLASS = "h-12"; 

const ScheduleView: React.FC<ScheduleViewProps> = ({ state, updateState, theme, t, onSync, isMinimalist: propIsMinimalist }) => {
  const isLight = theme === 'light';
  const isMinimalist = propIsMinimalist ?? state.settings.isMinimalistMode;
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  
  // View Mode Persistence from Global State
  const viewMode = state.scheduleConfig?.viewMode || 'grid';
  const plannerScrollPos = state.scheduleConfig?.plannerScrollPos || 0;

  const [selectedDayMobile, setSelectedDayMobile] = useState(new Date().getDay());
  
  // Grid State
  const [editingEvent, setEditingEvent] = useState<Partial<ScheduleEvent> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [autoPosition, setAutoPosition] = useState(false);
  const [currentTimeOffset, setCurrentTimeOffset] = useState(0);
  const [draggingId, setDraggingId] = useState<string | null>(null); // Shared for both Grid and Planner

  // Planner Drag State
  const [dragOverDay, setDragOverDay] = useState<number | null>(null);
  const [dragOverLessonId, setDragOverLessonId] = useState<string | null>(null);

  // Planner State
  const [newLessonText, setNewLessonText] = useState('');
  const [newLessonSubject, setNewLessonSubject] = useState('');
  const [newLessonType, setNewLessonType] = useState<'study' | 'custom'>('study');
  const [showPlannerInput, setShowPlannerInput] = useState<number | null>(null); // Index do dia sendo editado

  // Task Manager Local State
  const [taskManagerSource, setTaskManagerSource] = useState<{ id: string, type: 'lesson' | 'event' } | null>(null);
  const [newTaskText, setNewTaskText] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const plannerContainerRef = useRef<HTMLDivElement>(null);
  const scrollPosRef = useRef(plannerScrollPos); // To track without re-rendering

  const events = state.detailedSchedule || [];
  const lessons = state.weeklyLessons || [];

  const setViewMode = (mode: 'grid' | 'planner') => {
    updateState(prev => ({
        ...prev,
        scheduleConfig: {
            ...prev.scheduleConfig!,
            viewMode: mode
        }
    }));
  };

  // Restore Scroll Position for Planner
  useLayoutEffect(() => {
    if (viewMode === 'planner' && plannerContainerRef.current) {
        plannerContainerRef.current.scrollLeft = plannerScrollPos;
    }
  }, [viewMode]);

  // Save Scroll Position on Unmount
  useEffect(() => {
    return () => {
        if (viewMode === 'planner') {
            const currentPos = scrollPosRef.current;
            updateState(prev => ({
                ...prev,
                scheduleConfig: {
                    ...prev.scheduleConfig!,
                    plannerScrollPos: currentPos
                }
            }));
        }
    };
  }, [viewMode]); 

  // Update current time line every minute
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const minutes = (now.getHours() * 60) + now.getMinutes();
      setCurrentTimeOffset(minutes * PIXELS_PER_MINUTE);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    
    // Auto-scroll to current time on mount (Grid Mode)
    if (viewMode === 'grid') {
      setTimeout(() => {
          if(containerRef.current) {
              const scrollPos = (new Date().getHours() * 60 * PIXELS_PER_MINUTE) - 150;
              containerRef.current.scrollTop = Math.max(0, scrollPos);
          }
      }, 100);
    }

    return () => clearInterval(interval);
  }, [viewMode]);

  // --- ACTIONS: CLEAR ---
  const handleClearWeek = () => {
    if (confirm("Tem certeza que deseja apagar TODAS as tarefas da semana?")) {
        updateState(prev => ({ ...prev, weeklyLessons: [] }));
    }
  };

  const handleClearDay = (dayIndex: number) => {
    if (confirm(`Limpar todas as tarefas de ${DAYS[dayIndex]}?`)) {
        updateState(prev => ({
            ...prev,
            weeklyLessons: (prev.weeklyLessons || []).filter(l => l.dayIndex !== dayIndex)
        }));
    }
  };

  const handleClearGridWeek = () => {
    if (confirm("Tem certeza que deseja apagar TODOS os blocos da grade horária?")) {
        updateState(prev => ({ ...prev, detailedSchedule: [] }));
    }
  };

  const handleClearGridDay = (dayIndex: number) => {
    if (confirm(`Limpar todos os blocos de ${DAYS[dayIndex]} na grade horária?`)) {
        updateState(prev => ({
            ...prev,
            detailedSchedule: (prev.detailedSchedule || []).filter(e => e.dayIndex !== dayIndex)
        }));
    }
  };

  const handleUpdateDailyNote = (dayIndex: number, text: string) => {
    updateState(prev => {
        const currentPlannerMeta = prev.topicMetadata?.['planner'] || {};
        return {
            ...prev,
            topicMetadata: {
                ...prev.topicMetadata,
                'planner': {
                    ...currentPlannerMeta,
                    [dayIndex.toString()]: { notes: text }
                }
            }
        };
    });
  };

  // --- DRAG AND DROP (GRID) ---
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = "move";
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

    const startH = parseInt(event.startTime.split(':')[0]);
    const startM = parseInt(event.startTime.split(':')[1]);
    const endH = parseInt(event.endTime.split(':')[0]);
    const endM = parseInt(event.endTime.split(':')[1]);
    
    let durationMinutes = (endH * 60 + endM) - (startH * 60 + startM);
    if (durationMinutes < 0) durationMinutes += 24 * 60; 

    // Find all other events on the target day, sorted by start time
    const sortedDayEvents = events
        .filter(e => e.dayIndex === dayIndex && e.id !== eventId)
        .map(e => {
            const start = parseInt(e.startTime.split(':')[0]) * 60 + parseInt(e.startTime.split(':')[1]);
            const end = parseInt(e.endTime.split(':')[0]) * 60 + parseInt(e.endTime.split(':')[1]);
            return { start, end };
        })
        .sort((a, b) => a.start - b.start);

    let currentStart = hour * 60;
    
    // Resolve overlaps by pushing the start time forward
    for (const ev of sortedDayEvents) {
        // If there's an overlap (strict overlap, touching edges is fine)
        if (Math.max(currentStart, ev.start) < Math.min(currentStart + durationMinutes, ev.end)) {
            currentStart = ev.end;
        }
    }

    const newStartH = Math.floor(currentStart / 60) % 24;
    const newStartM = currentStart % 60; 
    
    const newEndTotalM = currentStart + durationMinutes;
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
    setDragOverDay(null);
    setDragOverLessonId(null);
  };

  // --- DRAG AND DROP (PLANNER) ---
  const handlePlannerDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('lessonId', id);
    e.dataTransfer.effectAllowed = "move";
    setDraggingId(id);
  };

  const handlePlannerDragOver = (e: React.DragEvent, dayIndex: number) => {
    e.preventDefault();
    setDragOverDay(dayIndex);
    // Note: We don't clear dragOverLessonId here because bubbling events from lessons are handled first?
    // Actually, dragOver on container fires if not handled by child or if bubbling.
    // We want to clear lesson ID if we are hovering empty space in column
    if (e.target === e.currentTarget) {
        setDragOverLessonId(null);
    }
  };

  const handlePlannerLessonDragOver = (e: React.DragEvent, lessonId: string, dayIndex: number) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent column handler from clearing the lesson ID
    setDragOverDay(dayIndex);
    if (lessonId !== draggingId) {
        setDragOverLessonId(lessonId);
    }
  };

  const handlePlannerDrop = (e: React.DragEvent, dayIndex: number, targetLessonId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    const draggedLessonId = e.dataTransfer.getData('lessonId');
    if (!draggedLessonId) return;

    if (draggedLessonId === targetLessonId) {
        handleDragEnd();
        return;
    }

    updateState(prev => {
      let newLessons = [...(prev.weeklyLessons || [])];
      const draggedIndex = newLessons.findIndex(l => l.id === draggedLessonId);
      if (draggedIndex === -1) return prev;

      const draggedLesson = { ...newLessons[draggedIndex] };
      
      // Remove from old position
      newLessons.splice(draggedIndex, 1);
      
      // Update day index
      draggedLesson.dayIndex = dayIndex;

      if (targetLessonId) {
        // Find index of target in the MODIFIED array (after removal)
        const targetIndex = newLessons.findIndex(l => l.id === targetLessonId);
        if (targetIndex !== -1) {
            // Insert before target
            newLessons.splice(targetIndex, 0, draggedLesson);
        } else {
            newLessons.push(draggedLesson);
        }
      } else {
        // Dropped on column (append)
        newLessons.push(draggedLesson);
      }

      onSync?.();

      return { ...prev, weeklyLessons: newLessons };
    });

    handleDragEnd();
  };

  const handleUpdateTask = (sourceId: string, sourceType: 'lesson' | 'event', taskId: string, text: string, done: boolean, isDelete = false) => {
    if (editingEvent && editingEvent.id === sourceId) {
        let tasks = [...(editingEvent.tasks || [])];
        if (isDelete) {
            tasks = tasks.filter(t => t.id !== taskId);
        } else {
            tasks = tasks.map(t => t.id === taskId ? { ...t, text, done } : t);
        }
        setEditingEvent(prev => prev ? { ...prev, tasks } : null);
    }

    updateState(prev => {
        let nextWeeklyLessons = prev.weeklyLessons ? [...prev.weeklyLessons] : [];
        let nextDetailedSchedule = prev.detailedSchedule ? [...prev.detailedSchedule] : [];

        if (sourceType === 'lesson') {
            const idx = nextWeeklyLessons.findIndex(l => l.id === sourceId);
            if (idx >= 0) {
                const lesson = { ...nextWeeklyLessons[idx] };
                let tasks = [...(lesson.tasks || [])];
                if (isDelete) {
                    tasks = tasks.filter(t => t.id !== taskId);
                } else {
                    tasks = tasks.map(t => t.id === taskId ? { ...t, text, done } : t);
                }
                lesson.tasks = tasks;
                nextWeeklyLessons[idx] = lesson;
            }
        } else {
            const idx = nextDetailedSchedule.findIndex(e => e.id === sourceId);
            const event = idx >= 0 ? { ...nextDetailedSchedule[idx] } : (editingEvent && editingEvent.id === sourceId ? { ...editingEvent } as ScheduleEvent : null);
            
            if (event) {
                let tasks = [...(event.tasks || [])];
                if (isDelete) {
                    tasks = tasks.filter(t => t.id !== taskId);
                } else {
                    tasks = tasks.map(t => {
                        if (t.id === taskId) {
                            if (t.linkedLessonId && t.done !== done) {
                                const lIdx = nextWeeklyLessons.findIndex(l => l.id === t.linkedLessonId);
                                if (lIdx >= 0) {
                                    nextWeeklyLessons[lIdx] = { ...nextWeeklyLessons[lIdx], completed: done };
                                }
                            }
                            return { ...t, text, done };
                        }
                        return t;
                    });
                }
                event.tasks = tasks;
                if (idx >= 0) {
                    nextDetailedSchedule[idx] = event;
                }
            }
        }

        return {
            ...prev,
            weeklyLessons: nextWeeklyLessons,
            detailedSchedule: nextDetailedSchedule
        };
    });
  };

  const handleAddTask = (sourceId: string, sourceType: 'lesson' | 'event', text: string, linkedLessonId?: string) => {
    if (!text.trim()) return;
    const newTask = { id: Date.now().toString(), text: text.trim(), done: false, linkedLessonId };

    if (editingEvent && editingEvent.id === sourceId) {
        setEditingEvent(prev => prev ? { ...prev, tasks: [...(prev.tasks || []), newTask] } : null);
    }

    updateState(prev => {
        let nextWeeklyLessons = prev.weeklyLessons ? [...prev.weeklyLessons] : [];
        let nextDetailedSchedule = prev.detailedSchedule ? [...prev.detailedSchedule] : [];

        if (sourceType === 'lesson') {
            const idx = nextWeeklyLessons.findIndex(l => l.id === sourceId);
            if (idx >= 0) {
                const lesson = { ...nextWeeklyLessons[idx] };
                lesson.tasks = [...(lesson.tasks || []), newTask];
                nextWeeklyLessons[idx] = lesson;
            }
        } else {
            const idx = nextDetailedSchedule.findIndex(e => e.id === sourceId);
            const event = idx >= 0 ? { ...nextDetailedSchedule[idx] } : (editingEvent && editingEvent.id === sourceId ? { ...editingEvent } as ScheduleEvent : null);
            
            if (event) {
                event.tasks = [...(event.tasks || []), newTask];
                if (idx >= 0) {
                    nextDetailedSchedule[idx] = event;
                }
            }
        }

        return {
            ...prev,
            weeklyLessons: nextWeeklyLessons,
            detailedSchedule: nextDetailedSchedule
        };
    });
    setNewTaskText('');
  };

  const getSourceTasks = () => {
    if (!taskManagerSource) return [];
    if (taskManagerSource.type === 'lesson') {
        return lessons.find(l => l.id === taskManagerSource.id)?.tasks || [];
    } else {
        const e = events.find(e => e.id === taskManagerSource.id) || (editingEvent && editingEvent.id === taskManagerSource.id ? editingEvent : null);
        return e?.tasks || [];
    }
  };

  const getSourceTitle = () => {
    if (!taskManagerSource) return '';
    if (taskManagerSource.type === 'lesson') {
        const l = lessons.find(l => l.id === taskManagerSource.id);
        return l ? `${l.subject}: ${l.title}` : '';
    } else {
        const e = events.find(e => e.id === taskManagerSource.id) || (editingEvent && editingEvent.id === taskManagerSource.id ? editingEvent : null);
        return e ? `${e.type === 'study' ? e.subject : e.title}` : '';
    }
  };

  const getDurationMins = () => {
    if (!editingEvent?.startTime || !editingEvent?.endTime) return 60;
    const [sh, sm] = editingEvent.startTime.split(':').map(Number);
    const [eh, em] = editingEvent.endTime.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff < 0) diff += 24 * 60;
    return diff;
  };

  const handleDurationChange = (mins: number) => {
    if (!editingEvent?.startTime) return;
    const [sh, sm] = editingEvent.startTime.split(':').map(Number);
    const newEnd = sh * 60 + sm + mins;
    const eh = Math.floor(newEnd / 60) % 24;
    const em = newEnd % 60;
    setEditingEvent({...editingEvent, endTime: `${eh.toString().padStart(2, '0')}:${em.toString().padStart(2, '0')}`});
  };

  // --- CRUD (GRID) ---
  const saveEvent = () => {
    if (!editingEvent?.startTime || !editingEvent?.endTime || editingEvent.dayIndex === undefined) {
      alert("Preencha horário e dia.");
      return;
    }
    
    if (editingEvent.type === 'study' && !editingEvent.subject) {
      alert("Selecione uma matéria.");
      return;
    }

    updateState(prev => {
      const newEvents = prev.detailedSchedule ? [...prev.detailedSchedule] : [];
      let nextWeeklyLessons = prev.weeklyLessons ? [...prev.weeklyLessons] : [];
      
      let finalStartTime = editingEvent.startTime!;
      let finalEndTime = editingEvent.endTime!;

      if (autoPosition) {
        const startH = parseInt(finalStartTime.split(':')[0]);
        const startM = parseInt(finalStartTime.split(':')[1]);
        const endH = parseInt(finalEndTime.split(':')[0]);
        const endM = parseInt(finalEndTime.split(':')[1]);
        let durationMinutes = (endH * 60 + endM) - (startH * 60 + startM);
        if (durationMinutes < 0) durationMinutes += 24 * 60;

        const dayEvents = newEvents.filter(e => e.dayIndex === editingEvent.dayIndex && e.id !== editingEvent.id);
        let currentStart = 8 * 60; // default 08:00
        if (dayEvents.length > 0) {
            const lastEvent = dayEvents.reduce((latest, current) => {
                const latestEnd = parseInt(latest.endTime.split(':')[0]) * 60 + parseInt(latest.endTime.split(':')[1]);
                const currentEnd = parseInt(current.endTime.split(':')[0]) * 60 + parseInt(current.endTime.split(':')[1]);
                return currentEnd > latestEnd ? current : latest;
            });
            currentStart = parseInt(lastEvent.endTime.split(':')[0]) * 60 + parseInt(lastEvent.endTime.split(':')[1]);
        }

        const sortedDayEvents = dayEvents
            .map(e => ({
                start: parseInt(e.startTime.split(':')[0]) * 60 + parseInt(e.startTime.split(':')[1]),
                end: parseInt(e.endTime.split(':')[0]) * 60 + parseInt(e.endTime.split(':')[1])
            }))
            .sort((a, b) => a.start - b.start);

        for (const ev of sortedDayEvents) {
            if (Math.max(currentStart, ev.start) < Math.min(currentStart + durationMinutes, ev.end)) {
                currentStart = ev.end;
            }
        }

        const newStartH = Math.floor(currentStart / 60) % 24;
        const newStartM = currentStart % 60; 
        
        const newEndTotalM = currentStart + durationMinutes;
        const newEndH = Math.floor(newEndTotalM / 60) % 24;
        const newEndM = newEndTotalM % 60;

        finalStartTime = `${newStartH.toString().padStart(2, '0')}:${newStartM.toString().padStart(2, '0')}`;
        finalEndTime = `${newEndH.toString().padStart(2, '0')}:${newEndM.toString().padStart(2, '0')}`;
      }

      const eventToSave: ScheduleEvent = {
        id: editingEvent.id || Date.now().toString() + Math.random(),
        dayIndex: editingEvent.dayIndex!,
        startTime: finalStartTime,
        endTime: finalEndTime,
        type: editingEvent.type || 'study',
        subject: editingEvent.subject,
        title: editingEvent.title,
        color: editingEvent.color,
        tasks: editingEvent.tasks || []
      };

      if (editingEvent.id) {
        const idx = newEvents.findIndex(e => e.id === editingEvent.id);
        if (idx >= 0) newEvents[idx] = eventToSave;
        else newEvents.push(eventToSave);
      } else {
        newEvents.push(eventToSave);
      }

      return { 
        ...prev, 
        detailedSchedule: newEvents,
        weeklyLessons: nextWeeklyLessons
      };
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
      id: 'event_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
      dayIndex,
      startTime: start,
      endTime: end,
      type: 'study',
      subject: state.subjects[0] || '',
      tasks: []
    });
    setAutoPosition(hour === undefined);
    setShowModal(true);
  };

  const openEditEvent = (event: ScheduleEvent) => {
    setEditingEvent({ ...event });
    setAutoPosition(false);
    setShowModal(true);
  };

  // --- CRUD (PLANNER) ---
  const addLesson = (dayIndex: number) => {
    if (!newLessonText.trim()) return;
    
    const subjectToUse = newLessonType === 'study' ? (newLessonSubject || (state.subjects[0] || 'Geral')) : 'Livre';

    const newLesson: WeeklyLesson = {
      id: Date.now().toString(),
      dayIndex,
      subject: subjectToUse,
      title: newLessonText,
      completed: false,
      type: newLessonType
    };

    updateState(prev => ({
      ...prev,
      weeklyLessons: [...(prev.weeklyLessons || []), newLesson]
    }));

    setNewLessonText('');
    setNewLessonSubject(subjectToUse); 
  };

  const toggleLesson = (id: string) => {
    updateState(prev => ({
      ...prev,
      weeklyLessons: (prev.weeklyLessons || []).map(l => l.id === id ? { ...l, completed: !l.completed } : l)
    }));
  };

  const deleteLesson = (id: string) => {
    updateState(prev => {
      // Remove linkedLessonId from any tasks in detailedSchedule that refer to this lesson
      const newSchedule = (prev.detailedSchedule || []).map(ev => ({
        ...ev,
        tasks: ev.tasks ? ev.tasks.map(t => t.linkedLessonId === id ? { ...t, linkedLessonId: undefined } : t) : []
      }));

      return {
        ...prev,
        detailedSchedule: newSchedule,
        weeklyLessons: (prev.weeklyLessons || []).filter(l => l.id !== id)
      };
    });
  };

  // --- RENDER HELPERS (GRID) ---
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

    // Always use color even in minimalist mode for Schedule Grid
    background = event.type === 'study' 
        ? `linear-gradient(135deg, ${state.subjectColors[event.subject || ''] || primaryColor}40 0%, ${state.subjectColors[event.subject || ''] || primaryColor}20 100%)`
        : (isLight ? '#f4f4f5' : '#27272a');
    borderLeftColor = event.type === 'study' ? (state.subjectColors[event.subject || ''] || primaryColor) : (isLight ? '#d4d4d8' : '#52525b');

    return {
      top: `${startMinutes * PIXELS_PER_MINUTE}px`,
      height: `${Math.max(30, durationMinutes * PIXELS_PER_MINUTE)}px`,
      background,
      borderLeft: `4px solid ${borderLeftColor}`,
      color: isLight ? '#18181b' : '#f4f4f5',
      boxShadow: `0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)`,
      opacity: isDragging ? 0.4 : 1,
      zIndex: isDragging ? 50 : 10,
      pointerEvents: draggingId ? 'none' : 'auto'
    };
  };

  const renderDayColumn = (dayIndex: number) => {
    const dayEvents = events.filter(e => e.dayIndex === dayIndex);
    const isToday = dayIndex === new Date().getDay();
    
    return (
      <div className="relative border-r border-dashed border-opacity-5 border-gray-500 w-full group/col" style={{ height: `${TOTAL_HEIGHT}px` }}>
        {HOURS.map(h => (
          <div key={h} 
               className={`absolute w-full border-b border-dashed transition-colors ${isLight ? 'border-zinc-100 hover:bg-zinc-50' : 'border-zinc-800/50 hover:bg-white/5'}`} 
               style={{ top: `${h*PIXELS_PER_HOUR}px`, height: `${PIXELS_PER_HOUR}px` }} 
               onClick={() => openNewEvent(dayIndex, h)}
               onDragOver={handleDragOver}
               onDrop={(e) => handleDrop(e, dayIndex, h)}
          />
        ))}
        {isToday && (
            <div 
                className={`absolute w-full border-t-2 z-10 pointer-events-none flex items-center ${isMinimalist ? (isLight ? 'border-black' : 'border-white') : 'border-red-500'}`}
                style={{ top: `${currentTimeOffset}px` }}
            >
                <div className={`w-2 h-2 rounded-full -ml-1 ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-red-500 shadow-[0_0_8px_red]'}`}></div>
            </div>
        )}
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
              {ev.tasks && ev.tasks.length > 0 && (
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1.5 pt-1 border-t border-dashed border-current/10 flex items-center gap-1 text-[9px] w-full min-w-0"
                >
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUpdateTask(ev.id, 'event', ev.tasks![0].id, ev.tasks![0].text, !ev.tasks![0].done);
                    }}
                    className="shrink-0 transition-all hover:scale-110 active:scale-95 text-current/75 hover:text-current focus:outline-none"
                  >
                    {ev.tasks[0].done ? (
                      <CheckSquare size={11} className="text-emerald-500 fill-emerald-500/10" />
                    ) : (
                      <div className="w-[11px] h-[11px] rounded-sm border border-current/50 hover:border-current" />
                    )}
                  </button>
                  <span className={`truncate flex-1 font-bold leading-none ${ev.tasks[0].done ? 'line-through opacity-50' : 'opacity-80'}`}>
                    {ev.tasks[0].text}
                  </span>
                  {ev.tasks.length > 1 && (
                    <span className="text-[7px] font-black px-1 py-0.5 rounded bg-current/5 font-mono scale-90 shrink-0 select-none opacity-60">
                      +{ev.tasks.length - 1}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const getProgressColor = (pct: number) => {
    if (pct === 100) return isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-emerald-500';
    if (pct > 50) return isMinimalist ? (isLight ? 'bg-zinc-600' : 'bg-zinc-400') : `bg-${primaryColor}-500`;
    return isLight ? 'bg-zinc-300' : 'bg-zinc-700';
  };

  // --- RENDER PLANNER COLUMN (NEW DESIGN) ---
  const renderPlannerColumn = (dayIndex: number) => {
    // Sort tasks: Incomplete first, Completed last
    const dayLessons = lessons
      .filter(l => l.dayIndex === dayIndex)
      .sort((a, b) => {
        if (a.completed === b.completed) return 0;
        return a.completed ? 1 : -1;
      });

    const completedCount = dayLessons.filter(l => l.completed).length;
    const totalCount = dayLessons.length;
    const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
    
    const isToday = dayIndex === new Date().getDay();
    const isInputOpen = showPlannerInput === dayIndex;
    const isDragOver = dragOverDay === dayIndex;
    const dailyNote = state.topicMetadata?.['planner']?.[dayIndex.toString()]?.notes || '';

    // Background Pattern Style for Empty Feel
    const bgPattern = isLight 
        ? `radial-gradient(circle, #e4e4e7 1px, transparent 1px)` 
        : `radial-gradient(circle, #27272a 1px, transparent 1px)`;

    return (
      <div 
        className={`flex flex-col h-full min-w-[300px] md:min-w-[340px] snap-center first:pl-0 mx-2 transition-all duration-200`}
        onDragOver={(e) => handlePlannerDragOver(e, dayIndex)}
        onDrop={(e) => handlePlannerDrop(e, dayIndex)}
      >
        {/* Column Container */}
        <div className={`flex flex-col h-full rounded-[2rem] border overflow-hidden transition-all duration-300 relative ${
            isDragOver
                ? (isLight ? `border-${primaryColor}-400 ring-2 ring-${primaryColor}-200 bg-${primaryColor}-50/30` : `border-${primaryColor}-500 ring-2 ring-${primaryColor}-900 bg-${primaryColor}-900/10`)
                : (isLight ? 'bg-zinc-50/30 border-zinc-200 shadow-sm' : 'bg-zinc-900/20 border-zinc-800 shadow-lg')
        } ${isToday && !isDragOver ? (isLight ? 'ring-2 ring-indigo-500/20 shadow-indigo-500/10' : 'ring-1 ring-indigo-500/40 shadow-indigo-500/10') : ''}`}>
            
            {/* Background Texture for "Filled" Look */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: bgPattern, backgroundSize: '20px 20px' }}></div>

            {/* Header */}
            <div className={`p-5 flex flex-col gap-3 border-b backdrop-blur-sm group/header relative z-10 ${
                isLight ? 'bg-white/80 border-zinc-100' : 'bg-[#0c0c0e]/80 border-zinc-800'
            }`}>
                <div className="flex justify-between items-center">
                    <span className={`text-sm font-black uppercase tracking-widest ${
                        isToday 
                            ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`) 
                            : (isLight ? 'text-zinc-400' : 'text-zinc-500')
                    }`}>
                        {DAYS[dayIndex]}
                    </span>
                    <div className="flex items-center gap-2">
                        <div className={`px-2 py-1 rounded-lg text-[10px] font-black ${
                            isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'
                        }`}>
                            {completedCount}/{totalCount}
                        </div>
                        {totalCount > 0 && (
                            <button 
                                onClick={() => handleClearDay(dayIndex)}
                                className={`p-1.5 rounded-lg opacity-0 group-hover/header:opacity-100 transition-all ${
                                    isLight ? 'hover:bg-red-50 text-zinc-400 hover:text-red-500' : 'hover:bg-red-900/20 text-zinc-600 hover:text-red-500'
                                }`}
                                title="Limpar Dia"
                            >
                                <Trash2 size={12} />
                            </button>
                        )}
                    </div>
                </div>
                
                {/* Progress Bar */}
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                    <div 
                        className={`h-full transition-all duration-1000 ${getProgressColor(progress)}`}
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {/* Tasks List */}
            <div className="flex-1 p-3 space-y-3 overflow-y-auto custom-scrollbar relative z-10">
                {dayLessons.map(lesson => (
                    <div 
                        key={lesson.id} 
                        draggable
                        onDragStart={(e) => handlePlannerDragStart(e, lesson.id)}
                        onDragOver={(e) => handlePlannerLessonDragOver(e, lesson.id, dayIndex)}
                        onDrop={(e) => handlePlannerDrop(e, dayIndex, lesson.id)}
                        className={`group relative p-4 rounded-xl border transition-all duration-200 hover:shadow-md cursor-grab active:cursor-grabbing ${
                        lesson.completed 
                            ? (isLight ? 'bg-zinc-50 border-zinc-200 opacity-60' : 'bg-zinc-900/50 border-zinc-800 opacity-60') 
                            : (isLight ? 'bg-white border-zinc-200' : 'bg-[#18181b] border-zinc-700')
                        } ${draggingId === lesson.id ? 'opacity-40 scale-95 border-dashed' : ''}
                        ${dragOverLessonId === lesson.id && draggingId !== lesson.id ? (isLight ? 'border-t-4 border-t-indigo-400' : 'border-t-4 border-t-indigo-500') : ''}
                    `}>
                        {/* Drag Handle Overlay */}
                        <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-30 cursor-grab active:cursor-grabbing">
                            <GripVertical size={16} />
                        </div>

                        {/* Subject Line Indicator - Always visible even in minimalist */}
                        <div className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full`} style={{ backgroundColor: lesson.type === 'custom' ? (isLight ? '#d4d4d8' : '#52525b') : (state.subjectColors[lesson.subject] || (isLight ? '#e4e4e7' : '#27272a')) }}></div>

                        <div className="flex items-start gap-3 pl-2">
                            <button 
                                onClick={(e) => { e.stopPropagation(); toggleLesson(lesson.id); }} 
                                className={`mt-0.5 shrink-0 transition-colors ${
                                    lesson.completed 
                                        ? (isMinimalist ? (isLight ? 'text-zinc-400' : 'text-zinc-500') : 'text-emerald-500') 
                                        : (isLight ? 'text-zinc-300 hover:text-zinc-400' : 'text-zinc-600 hover:text-zinc-500')
                                }`}
                            >
                                {lesson.completed ? <CheckSquare size={18} /> : <div className="w-[18px] h-[18px] rounded border-2 border-current" />}
                            </button>
                            
                            <div 
                                className="flex-1 min-w-0 flex flex-col gap-1 cursor-pointer"
                                onClick={() => setTaskManagerSource({ id: lesson.id, type: 'lesson' })}
                            >
                                <div className="flex items-center justify-between">
                                    <span className={`text-[9px] font-black uppercase tracking-wider opacity-60 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                                        {lesson.type === 'custom' ? 'Livre' : lesson.subject}
                                    </span>
                                    {(lesson.tasks?.length || 0) > 0 && (
                                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-500'}`}>
                                            {lesson.tasks?.filter(t => t.done).length}/{lesson.tasks?.length}
                                        </span>
                                    )}
                                </div>
                                <p className={`text-xs font-bold leading-relaxed transition-all ${
                                    lesson.completed ? 'line-through text-zinc-400 decoration-zinc-300' : (isLight ? 'text-zinc-800' : 'text-zinc-200')
                                }`}>
                                    {lesson.title}
                                </p>
                            </div>

                            <button onClick={(e) => { e.stopPropagation(); deleteLesson(lesson.id); }} className={`opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg ${
                                isLight ? 'hover:bg-red-50 text-red-300 hover:text-red-500' : 'hover:bg-red-900/20 text-zinc-600 hover:text-red-500'
                            }`}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </div>
                ))}

                {/* Styled Empty State */}
                {dayLessons.length === 0 && !isInputOpen && (
                    <div className={`h-full min-h-[120px] flex flex-col items-center justify-center rounded-2xl m-1 border-2 border-dashed ${isLight ? 'border-zinc-200 bg-zinc-50/50' : 'border-zinc-800 bg-zinc-900/20'}`}>
                        <div className={`p-4 rounded-full mb-2 ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                            <Target size={24} className={`opacity-20 ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`}`} />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Dia Livre</span>
                    </div>
                )}

                {/* Input Area */}
                {isInputOpen ? (
                    <div className={`p-4 rounded-2xl border shadow-lg animate-slide-up ${isLight ? 'bg-white border-zinc-200' : 'bg-[#18181b] border-zinc-700'}`}>
                        <div className={`flex p-1 rounded-xl border mb-3 ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                            <button 
                                onClick={() => setNewLessonType('study')} 
                                className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${newLessonType === 'study' ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-md`) : 'text-zinc-500'}`}
                            >
                                Estudo
                            </button>
                            <button 
                                onClick={() => setNewLessonType('custom')} 
                                className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${newLessonType === 'custom' ? `bg-zinc-600 text-white shadow-md` : 'text-zinc-500'}`}
                            >
                                Livre
                            </button>
                        </div>

                        {newLessonType === 'study' && (
                            <select 
                                value={newLessonSubject}
                                onChange={(e) => setNewLessonSubject(e.target.value)}
                                className={`w-full text-xs font-bold uppercase mb-3 bg-transparent outline-none cursor-pointer ${isLight ? 'text-zinc-600' : 'text-zinc-300'}`}
                            >
                                <option value="">Selecionar Matéria...</option>
                                {state.subjects.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        )}
                        
                        <textarea 
                            autoFocus
                            value={newLessonText}
                            onChange={(e) => setNewLessonText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    addLesson(dayIndex);
                                }
                            }}
                            placeholder={newLessonType === 'study' ? "O que estudar?" : "Ex: Academia, Dormir..."}
                            className={`w-full text-sm font-medium bg-transparent outline-none mb-3 resize-none h-20 ${isLight ? 'text-zinc-900 placeholder-zinc-400' : 'text-white placeholder-zinc-600'}`}
                        />
                        
                        <div className="flex gap-2">
                            <button onClick={() => addLesson(dayIndex)} className={`flex-1 py-2 rounded-xl text-xs font-black uppercase ${isLight ? `bg-${primaryColor}-600 text-white` : `bg-${primaryColor}-600 text-white`} shadow-lg hover:opacity-90`}>
                                Adicionar
                            </button>
                            <button onClick={() => setShowPlannerInput(null)} className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${isLight ? 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}>
                                Cancelar
                            </button>
                        </div>
                    </div>
                ) : (
                    <button 
                        onClick={() => { setShowPlannerInput(dayIndex); setNewLessonText(''); setNewLessonSubject(state.subjects[0] || ''); setNewLessonType('study'); }}
                        className={`w-full py-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all group ${
                            isLight 
                                ? 'border-zinc-200 text-zinc-400 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-600' 
                                : 'border-zinc-800 text-zinc-600 hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-400'
                        }`}
                    >
                        <Plus size={14} className="group-hover:scale-110 transition-transform" /> Adicionar
                    </button>
                )}
            </div>

            {/* Footer Note Area - Fills Visual Void */}
            <div className={`p-4 border-t flex flex-col gap-2 relative z-10 ${isLight ? 'bg-zinc-50/80 border-zinc-100' : 'bg-zinc-900/40 border-zinc-800'}`}>
                <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                    <StickyNote size={12} />
                    <span>Foco do Dia</span>
                </div>
                <div className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                    dailyNote ? (isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950 border-zinc-700') : (isLight ? 'bg-transparent border-transparent hover:bg-white hover:border-zinc-200' : 'bg-transparent border-transparent hover:bg-zinc-950 hover:border-zinc-800')
                }`}>
                    <PenLine size={12} className={`shrink-0 ${isLight ? 'text-zinc-300' : 'text-zinc-600'}`} />
                    <input 
                        value={dailyNote}
                        onChange={(e) => handleUpdateDailyNote(dayIndex, e.target.value)}
                        placeholder="Escreva seu objetivo..."
                        className={`w-full bg-transparent outline-none text-xs font-medium truncate ${isLight ? 'text-zinc-700 placeholder-zinc-400' : 'text-zinc-300 placeholder-zinc-600'}`}
                    />
                </div>
            </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-[calc(100vh-60px)] flex flex-col animate-fade-in -mt-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 px-4 md:px-0 shrink-0">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
            {viewMode === 'grid' ? <Clock size={24} /> : <ListTodo size={24} />}
          </div>
          <div>
            <h1 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{viewMode === 'grid' ? t.cronograma : 'Planejador de Aulas'}</h1>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium hidden md:block`}>
              {viewMode === 'grid' ? 'Fluxo contínuo 24h. Arraste para mover.' : 'Planeje o que estudar em cada dia da semana.'}
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
            {viewMode === 'planner' && lessons.length > 0 && (
                <button 
                    onClick={handleClearWeek}
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 border transition-all ${
                        isLight ? 'border-zinc-200 text-zinc-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200' : 'border-zinc-800 text-zinc-400 hover:bg-red-900/20 hover:text-red-500 hover:border-red-900/50'
                    }`}
                    title="Limpar toda a semana"
                >
                    <Eraser size={14} /> Limpar Semana
                </button>
            )}

            {viewMode === 'grid' && events.length > 0 && (
                <button 
                    onClick={handleClearGridWeek}
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 border transition-all ${
                        isLight ? 'border-zinc-200 text-zinc-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200' : 'border-zinc-800 text-zinc-400 hover:bg-red-900/20 hover:text-red-500 hover:border-red-900/50'
                    }`}
                    title="Limpar todos os blocos"
                >
                    <Eraser size={14} /> Limpar Semana
                </button>
            )}

            <div className="flex gap-2 bg-zinc-900/5 p-1 rounded-xl border border-white/5">
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'grid' ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-lg`) : (isLight ? 'text-zinc-500' : 'text-zinc-400')}`}
                >
                    Grade Horária
                </button>
                <button 
                    onClick={() => setViewMode('planner')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'planner' ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-lg`) : (isLight ? 'text-zinc-500' : 'text-zinc-400')}`}
                >
                    Planejador
                </button>
            </div>
        </div>

        {viewMode === 'grid' && (
          <button 
            onClick={() => openNewEvent(selectedDayMobile)}
            className={`hidden md:flex px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg hover:scale-105 transition-all ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white`}`}
          >
            <Plus size={16} className="inline mr-2" /> Novo Bloco
          </button>
        )}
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

      {/* VIEW CONTENT */}
      <div 
        ref={containerRef}
        className={`flex-1 overflow-y-auto custom-scrollbar relative rounded-3xl border shadow-2xl ${isLight ? 'bg-white border-zinc-200 shadow-zinc-200/50' : 'bg-[#0c0c0e] border-zinc-800 shadow-black/50'}`}
      >
        {viewMode === 'grid' ? (
            <div className="flex min-w-[600px] md:min-w-full">
              {/* Time Column */}
              <div className={`w-14 shrink-0 flex flex-col border-r ${isLight ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-900/50'} sticky left-0 z-30`}>
                <div className={`${HEADER_HEIGHT_CLASS} border-b ${isLight ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-900'} sticky top-0 z-40 flex items-center justify-center`}>
                  <Clock size={16} className={isLight ? 'text-zinc-400' : 'text-zinc-600'} />
                </div>
                {HOURS.map(h => (
                  <div key={h} className="relative w-full" style={{ height: `${PIXELS_PER_HOUR}px` }}>
                    <div className={`absolute right-2 text-xs font-black font-mono ${isLight ? 'text-zinc-400' : 'text-zinc-500'} ${h === 0 ? 'top-1' : 'top-0 -translate-y-1/2'}`}>
                      {h.toString().padStart(2, '0')}:00
                    </div>
                  </div>
                ))}
              </div>

              {/* Days Columns */}
              <div className="flex-1 flex">
                {DAYS.map((dayName, idx) => (
                  <div 
                    key={dayName} 
                    className={`flex-1 min-w-[100px] flex flex-col group/header ${selectedDayMobile !== idx ? 'hidden md:flex' : 'flex'}`}
                  >
                    <div className={`${HEADER_HEIGHT_CLASS} flex items-center justify-between px-3 font-black uppercase text-[10px] tracking-widest sticky top-0 z-20 border-b backdrop-blur-md ${
                      isLight 
                        ? 'bg-white/90 border-zinc-100 text-zinc-600' 
                        : 'bg-[#0c0c0e]/90 border-zinc-800 text-zinc-400'
                    } ${idx === new Date().getDay() ? (isMinimalist ? (isLight ? 'text-black bg-zinc-200' : 'text-white bg-zinc-800') : (isLight ? 'text-indigo-600 bg-indigo-50/50' : 'text-indigo-400 bg-indigo-900/20')) : ''}`}>
                      <span>{dayName}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearGridDay(idx);
                        }}
                        className={`opacity-60 md:opacity-0 md:group-hover/header:opacity-100 transition-opacity p-1 rounded-lg ${
                          isLight ? 'hover:bg-red-50 text-red-500' : 'hover:bg-red-950/20 text-red-400'
                        }`}
                        title={`Limpar ${dayName}`}
                      >
                        <Eraser size={11} />
                      </button>
                    </div>
                    {renderDayColumn(idx)}
                  </div>
                ))}
              </div>
            </div>
        ) : (
            // PLANNER MODE
            <div 
                ref={plannerContainerRef}
                onScroll={(e) => { scrollPosRef.current = e.currentTarget.scrollLeft; }}
                className="flex h-full min-w-[800px] md:min-w-full overflow-x-auto pb-4 custom-scrollbar"
            >
                {DAYS.map((dayName, idx) => (
                    <div 
                        key={dayName} 
                        className={`h-full ${selectedDayMobile !== idx ? 'hidden md:flex' : 'flex'}`}
                    >
                        {renderPlannerColumn(idx)}
                    </div>
                ))}
            </div>
        )}
      </div>

      {/* GRID EDIT MODAL */}
      {showModal && editingEvent && viewMode === 'grid' && (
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
              {/* Added checklist access button in grid modal */}
              <button 
                onClick={() => { setTaskManagerSource({ id: editingEvent.id!, type: 'event' }); }}
                className={`w-full p-4 rounded-xl border flex items-center justify-between group transition-all ${isLight ? 'bg-zinc-50 border-zinc-200 hover:border-zinc-300' : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'}`}
              >
                  <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isLight ? 'bg-white' : 'bg-zinc-800'}`}>
                        <CheckSquare size={18} className={isLight ? 'text-zinc-500' : 'text-zinc-400'} />
                      </div>
                      <div className="text-left">
                        <span className={`block text-sm font-bold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>Checklist / Tarefas</span>
                        <span className="text-[10px] font-medium text-zinc-500 uppercase">{(editingEvent.tasks?.length || 0)} itens definidos</span>
                      </div>
                  </div>
                  <ChevronRight size={16} className="text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                  <input type="checkbox" id="autoPosition" checked={autoPosition} onChange={e => setAutoPosition(e.target.checked)} className="rounded" />
                  <label htmlFor="autoPosition" className={`text-xs font-bold ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>Auto-posicionar (sem horário fixo)</label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {!autoPosition && (
                    <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Início</label>
                    <input type="time" value={editingEvent.startTime} onChange={e => setEditingEvent({...editingEvent, startTime: e.target.value})} className={`w-full p-3 rounded-xl font-bold border outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`} />
                    </div>
                )}
                <div className={autoPosition ? 'col-span-2' : ''}>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Duração (Minutos)</label>
                  <input type="number" min="5" step="5" value={getDurationMins()} onChange={e => handleDurationChange(parseInt(e.target.value) || 60)} className={`w-full p-3 rounded-xl font-bold border outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`} />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1 block">Tipo de Bloco</label>
                <div className={`flex p-1 rounded-xl border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                  <button onClick={() => setEditingEvent({...editingEvent, type: 'study'})} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${editingEvent.type === 'study' ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-md`) : 'text-zinc-500'}`}>Estudo (Foco)</button>
                  <button onClick={() => setEditingEvent({...editingEvent, type: 'custom'})} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${editingEvent.type === 'custom' ? `bg-zinc-600 text-white shadow-md` : 'text-zinc-500'}`}>Livre / Outros</button>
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
      {/* TASK MANAGER MODAL */}
      {taskManagerSource && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
             <div className={`w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-up relative ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                <button onClick={() => setTaskManagerSource(null)} className={`absolute top-8 right-8 p-2 rounded-full ${isLight ? 'hover:bg-zinc-100' : 'hover:bg-zinc-800'}`}><X size={20}/></button>
                
                <div>
                   <div className="flex items-center gap-3 mb-2">
                        <div className={`p-2 rounded-xl ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white`}`}>
                            <CheckSquare size={20} />
                        </div>
                        <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Checklist do Bloco</h3>
                   </div>
                   <p className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                        {getSourceTitle()}
                   </p>
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex gap-2">
                        <input 
                            autoFocus
                            value={newTaskText}
                            onChange={e => setNewTaskText(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddTask(taskManagerSource.id, taskManagerSource.type, newTaskText)}
                            placeholder="Adicionar tarefa..."
                            className={`flex-1 p-4 rounded-2xl border outline-none font-bold text-sm ${isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`}
                        />
                        <button 
                            onClick={() => handleAddTask(taskManagerSource.id, taskManagerSource.type, newTaskText)}
                            className={`p-4 rounded-2xl flex items-center justify-center transition-all ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white`}`}
                        >
                            <Plus size={20} />
                        </button>
                    </div>

                    {taskManagerSource.type === 'event' && (() => {
                        const linkedLessonIds = new Set<string>();
                        events.forEach(e => {
                            e.tasks?.forEach(t => {
                                if (t.linkedLessonId) linkedLessonIds.add(t.linkedLessonId);
                            });
                        });
                        if (editingEvent) {
                            editingEvent.tasks?.forEach(t => {
                                if (t.linkedLessonId) linkedLessonIds.add(t.linkedLessonId);
                            });
                        }
                        const targetEvent = events.find(ev => ev.id === taskManagerSource.id) || (editingEvent && editingEvent.id === taskManagerSource.id ? editingEvent : null);
                        const availableLessons = lessons.filter(l => {
                            if (linkedLessonIds.has(l.id) || l.completed) return false;
                            if (targetEvent) {
                                if (targetEvent.type === 'study') {
                                    return l.type !== 'custom' && l.subject === targetEvent.subject;
                                } else {
                                    return l.type === 'custom';
                                }
                            }
                            return true;
                        });
                        
                        if (availableLessons.length > 0) {
                            return (
                                <div className="mt-1">
                                    <label className={`text-[10px] font-black uppercase mb-1 block ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>Vincular ao Planejador</label>
                                    <select
                                        value=""
                                        onChange={e => {
                                            const lessonId = e.target.value;
                                            if (lessonId) {
                                                const lesson = availableLessons.find(l => l.id === lessonId);
                                                if (lesson) {
                                                    handleAddTask(taskManagerSource.id, taskManagerSource.type, lesson.title, lesson.id);
                                                }
                                            }
                                        }}
                                        className={`w-full p-3 rounded-xl font-bold border outline-none text-xs cursor-pointer ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900/50 border-zinc-800 text-white'}`}
                                    >
                                        <option value="">Selecionar link do planejador...</option>
                                        {availableLessons.map(l => (
                                            <option key={l.id} value={l.id}>{DAYS[l.dayIndex]}: {l.subject} - {l.title}</option>
                                        ))}
                                    </select>
                                </div>
                            );
                        }
                        return null;
                    })()}

                    <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-2 pr-2">
                        {getSourceTasks().length > 0 ? getSourceTasks().map(task => (
                            <div key={task.id} className={`flex items-center gap-3 p-4 rounded-2xl border transition-all ${isLight ? 'bg-white border-zinc-100 hover:border-zinc-200' : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700'}`}>
                                <button 
                                    onClick={() => handleUpdateTask(taskManagerSource.id, taskManagerSource.type, task.id, task.text, !task.done)}
                                    className={`shrink-0 transition-colors ${task.done ? 'text-emerald-500' : (isLight ? 'text-zinc-300' : 'text-zinc-600')}`}
                                >
                                    {task.done ? <CheckSquare size={20} /> : <div className="w-5 h-5 rounded border-2 border-current" />}
                                </button>
                                <input 
                                    value={task.text}
                                    onChange={e => handleUpdateTask(taskManagerSource.id, taskManagerSource.type, task.id, e.target.value, task.done)}
                                    className={`flex-1 bg-transparent outline-none text-xs font-bold ${task.done ? 'line-through text-zinc-400' : (isLight ? 'text-zinc-800' : 'text-zinc-200')}`}
                                />
                                <button 
                                    onClick={() => handleUpdateTask(taskManagerSource.id, taskManagerSource.type, task.id, task.text, task.done, true)}
                                    className="p-2 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 text-zinc-400 transition-all"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        )) : (
                            <div className="py-10 text-center opacity-30">
                                <ListTodo size={40} className="mx-auto mb-2" />
                                <p className="text-[10px] font-black uppercase tracking-widest">Nenhuma tarefa adicionada</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="pt-2">
                    <button 
                        onClick={() => { setTaskManagerSource(null); onSync?.(); }}
                        className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-lg`}`}
                    >
                        Concluir e Sincronizar
                    </button>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(ScheduleView);
