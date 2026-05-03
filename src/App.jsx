import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  CheckCircle2, Circle, Play, Pause, Square, 
  BarChart2, ListTodo, Timer, Plus, Trash2, PieChart,
  Music, CloudRain, Coffee, BookOpen, CalendarHeart, PenLine, Award, PartyPopper, 
  History, XCircle, Settings2, Tag
} from 'lucide-react';

// --- 常量配置 ---
const QUOTES = [
  "今天的单词背完了吗？又离梦想近了一步鸭！",
  "考研是一场马拉松，别怕，我在终点等你。🏃‍♀️",
  "香香最棒啦，今天也要元气满满哦！✨",
  "累了就休息一下，我一直都在你身边。💖",
  "把不会的题都吃掉！变成聪明的香香护士！"
];

const DEFAULT_TAGS = [
  { id: 'english', label: '英语', color: 'bg-blue-100 text-blue-500', icon: '📝' },
  { id: 'politics', label: '政治', color: 'bg-red-100 text-red-500', icon: '🚩' },
  { id: 'nursing', label: '护理综合', color: 'bg-purple-100 text-purple-500', icon: '💊' },
  { id: 'major', label: '专业课', color: 'bg-emerald-100 text-emerald-500', icon: '📚' },
  { id: 'other', label: '其他', color: 'bg-pink-100 text-pink-500', icon: '✨' }
];

const NOISES = {
  none: { name: '关闭', icon: <Music size={18}/> },
  rain: { name: '下雨', url: 'https://cdn.pixabay.com/audio/2021/08/09/audio_dc39b8cfaa.mp3', icon: <CloudRain size={18}/> },
  library: { name: '图书馆', url: 'https://cdn.pixabay.com/audio/2022/11/22/audio_febc508520.mp3', icon: <BookOpen size={18}/> },
  cafe: { name: '咖啡馆', url: 'https://cdn.pixabay.com/audio/2022/11/06/audio_a12ba7224f.mp3', icon: <Coffee size={18}/> }
};

// --- 增强版数字输入框修复样式 ---
const inputStyle = {
  WebkitAppearance: 'none',
  MozAppearance: 'textfield',
  margin: 0,
  padding: 0,
  border: 'none',
  width: '100%',
  textAlign: 'center',
  backgroundColor: 'transparent',
  outline: 'none',
  fontSize: '1.125rem',
  fontWeight: 'bold',
  color: '#db2777' // text-pink-600
};

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// ----------------------------------------------------------------------
// 核心逻辑与组件
// ----------------------------------------------------------------------

export default function App() {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('pomodoro_tasks');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [records, setRecords] = useState(() => {
    const saved = localStorage.getItem('pomodoro_records');
    return saved ? JSON.parse(saved) : [];
  });

  const [userTags, setUserTags] = useState(() => {
    const saved = localStorage.getItem('pomodoro_user_tags');
    return saved ? JSON.parse(saved) : DEFAULT_TAGS;
  });
  const [isManagingTags, setIsAddingTagUI] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [newTagEmoji, setNewTagEmoji] = useState('✨');

  const [activeTab, setActiveTab] = useState('timer'); 
  const [chartType, setChartType] = useState('bar'); 

  const [eventName, setEventName] = useState(() => localStorage.getItem('pomodoro_event_name') || '考研初试');
  const [eventDate, setEventDate] = useState(() => localStorage.getItem('pomodoro_event_date') || '2026-12-26');
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [tempEventName, setTempEventName] = useState(eventName);
  const [tempEventDate, setTempEventDate] = useState(eventDate);

  const [focusDuration, setFocusDuration] = useState(25 * 60); 
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [timerState, setTimerState] = useState('idle'); 
  const [targetTime, setTargetTime] = useState(null); 
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [focusStartTime, setFocusStartTime] = useState(null);
  const [inputHours, setInputHours] = useState("0"); 
  const [inputMins, setInputMins] = useState("25"); 

  const [newTaskTag, setNewTaskTag] = useState(userTags[0]?.id || 'english');
  const [showRestModal, setShowRestModal] = useState(false);
  const [restTimeLeft, setRestTimeLeft] = useState(0);
  const [activeNoise, setActiveNoise] = useState('none');
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [completedData, setCompletedData] = useState({ taskName: '', duration: 0 });
  const audioRef = useRef(null);
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => localStorage.setItem('pomodoro_tasks', JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem('pomodoro_records', JSON.stringify(records)), [records]);
  useEffect(() => localStorage.setItem('pomodoro_user_tags', JSON.stringify(userTags)), [userTags]);
  useEffect(() => localStorage.setItem('pomodoro_event_name', eventName), [eventName]);
  useEffect(() => localStorage.setItem('pomodoro_event_date', eventDate), [eventDate]);

  useEffect(() => {
    if (activeNoise !== 'none') {
      if (!audioRef.current) {
        audioRef.current = new Audio(NOISES[activeNoise].url);
        audioRef.current.loop = true;
      } else {
        audioRef.current.src = NOISES[activeNoise].url;
      }
      audioRef.current.play().catch(e => console.log('Audio play failed:', e));
    } else {
      if (audioRef.current) audioRef.current.pause();
    }
  }, [activeNoise]);

  useEffect(() => {
    let interval;
    if (showRestModal && restTimeLeft > 0) {
      interval = setInterval(() => setRestTimeLeft(prev => prev - 1), 1000);
    } else if (showRestModal && restTimeLeft <= 0) {
      setShowRestModal(false);
    }
    return () => clearInterval(interval);
  }, [showRestModal, restTimeLeft]);

  const handleTimerComplete = useCallback(() => {
    setTimerState('idle');
    setTargetTime(null);
    setTimeLeft(focusDuration);
    
    let taskNameToShow = "自由专注";
    if (focusStartTime) {
      const newRecord = {
        id: Date.now().toString(),
        taskId: selectedTaskId,
        startTime: focusStartTime,
        duration: focusDuration, 
        completed: true,
        date: getLocalDateString()
      };
      setRecords(prev => [newRecord, ...prev]);
      if (selectedTaskId) {
        setTasks(prevTasks => {
          const task = prevTasks.find(t => t.id === selectedTaskId);
          if (task) taskNameToShow = task.text;
          return prevTasks.map(t => t.id === selectedTaskId ? { ...t, completed: true } : t);
        });
      }
    }
    setCompletedData({ taskName: taskNameToShow, duration: focusDuration });
    setShowCompletionModal(true);
    if (focusDuration >= 3600) {
      setRestTimeLeft(10 * 60);
      setShowRestModal(true);
    }
  }, [focusStartTime, selectedTaskId, focusDuration]);

  useEffect(() => {
    let intervalId;
    if (timerState === 'running' && targetTime) {
      intervalId = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((targetTime - now) / 1000));
        setTimeLeft(remaining);
        if (remaining <= 0) handleTimerComplete();
      }, 200);
    }
    return () => clearInterval(intervalId);
  }, [timerState, targetTime, handleTimerComplete]);

  const toggleTimer = () => {
    if (timerState === 'idle') {
      setTimerState('running');
      setTargetTime(Date.now() + timeLeft * 1000);
      setFocusStartTime(Date.now());
    } else if (timerState === 'running') {
      setTimerState('paused');
      setTargetTime(null); 
    } else if (timerState === 'paused') {
      setTimerState('running');
      setTargetTime(Date.now() + timeLeft * 1000);
    }
  };

  const stopTimer = () => {
    if (window.confirm("确定要放弃当前的番茄钟吗？专注将被中断。")) {
      if (focusStartTime) {
        const actualDuration = focusDuration - timeLeft;
        if (actualDuration > 5) {
          const newRecord = {
            id: Date.now().toString(),
            taskId: selectedTaskId,
            startTime: focusStartTime,
            duration: actualDuration,
            completed: false,
            date: getLocalDateString()
          };
          setRecords(prev => [newRecord, ...prev]);
        }
      }
      setTimerState('idle');
      setTargetTime(null);
      setTimeLeft(focusDuration);
    }
  };

  const handleCustomTimeChange = (hVal, mVal) => {
    setInputHours(hVal);
    setInputMins(mVal);
    const h = parseInt(hVal, 10) || 0;
    const m = parseInt(mVal, 10) || 0;
    if (h >= 0 && m >= 0 && (h > 0 || m > 0)) {
      const totalSeconds = h * 3600 + m * 60;
      setFocusDuration(totalSeconds);
      setTimeLeft(totalSeconds);
    }
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const newTask = {
      id: Date.now().toString(),
      text: newTaskText.trim(),
      tagId: newTaskTag, 
      completed: false,
      createdAt: Date.now()
    };
    setTasks([newTask, ...tasks]);
    setNewTaskText('');
  };

  const toggleTask = (id) => setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  const deleteTask = (id) => { setTasks(tasks.filter(t => t.id !== id)); if (selectedTaskId === id) setSelectedTaskId(null); };
  const deleteRecord = (id) => { if (window.confirm("确定要删除这条专注记录吗？")) setRecords(records.filter(r => r.id !== id)); };

  const addNewTag = () => {
    if (!newTagInput.trim()) return;
    const colors = ['bg-pink-100 text-pink-500', 'bg-purple-100 text-purple-500', 'bg-blue-100 text-blue-500', 'bg-emerald-100 text-emerald-500', 'bg-amber-100 text-amber-500'];
    const newTag = { id: Date.now().toString(), label: newTagInput.trim(), icon: newTagEmoji, color: colors[userTags.length % colors.length] };
    setUserTags([...userTags, newTag]);
    setNewTagInput('');
    setIsAddingTagUI(false);
  };

  const deleteTag = (id) => { if (userTags.length > 1) setUserTags(userTags.filter(t => t.id !== id)); };

  const renderTasks = () => {
    const today = new Date(); today.setHours(0, 0, 0, 0); 
    const targetDateObj = new Date(eventDate + 'T00:00:00');
    const daysLeft = Math.ceil((targetDateObj - today) / (1000 * 60 * 60 * 24));
    const quoteIndex = today.getDate() % QUOTES.length;

    return (
      <div className="flex flex-col h-full bg-pink-50/50 p-4 pt-6">
        {isEditingEvent ? (
          <div className="mb-6 bg-white border border-pink-200 p-5 rounded-3xl shadow-sm animate-fade-in">
            <h3 className="text-pink-500 font-bold mb-3 text-sm flex items-center gap-2"><CalendarHeart size={16}/> 自定义倒数日</h3>
            <input type="text" value={tempEventName} onChange={e => setTempEventName(e.target.value)} placeholder="如: 考研初试" className="w-full mb-3 px-4 py-2.5 rounded-xl border border-pink-100 outline-none text-sm text-gray-700 bg-gray-50" />
            <input type="date" value={tempEventDate} onChange={e => setTempEventDate(e.target.value)} className="w-full mb-4 px-4 py-2.5 rounded-xl border border-pink-100 outline-none text-sm text-gray-700 bg-gray-50" />
            <div className="flex gap-3">
              <button onClick={() => setIsEditingEvent(false)} className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-500 text-sm font-medium">取消</button>
              <button onClick={() => { setEventName(tempEventName); setEventDate(tempEventDate); setIsEditingEvent(false); }} className="flex-1 py-2.5 rounded-xl bg-pink-400 text-white text-sm font-medium" >保存</button>
            </div>
          </div>
        ) : (
          <div className="mb-6 bg-gradient-to-r from-pink-400 to-rose-400 p-5 rounded-3xl shadow-md text-white relative overflow-hidden group">
            <button onClick={() => { setTempEventName(eventName); setTempEventDate(eventDate); setIsEditingEvent(true); }} className="absolute right-4 top-4 p-1.5 bg-white/20 rounded-full opacity-70" > <PenLine size={16} /> </button>
            <div className="absolute right-[-10px] top-[-10px] opacity-20 pointer-events-none"> <CalendarHeart size={100} /> </div>
            <div className="relative z-10">
              <div className="text-pink-100 text-sm mb-1">距离 {eventName} 还有</div>
              <div className="text-4xl font-bold mb-3">{daysLeft > 0 ? daysLeft : 0} <span className="text-base font-normal">天</span></div>
              <div className="bg-white/20 px-3 py-1.5 rounded-xl text-xs backdrop-blur-sm inline-block max-w-full truncate"> {QUOTES[quoteIndex]} </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="text-xl font-bold text-pink-600">🌸 香香的必胜清单</h2>
          <button onClick={() => setIsAddingTagUI(!isManagingTags)} className={`p-2 rounded-full transition-colors ${isManagingTags ? 'bg-pink-400 text-white' : 'bg-white text-pink-400 border border-pink-100 shadow-sm'}`} title="管理标签"> <Settings2 size={18} /> </button>
        </div>

        {isManagingTags && (
          <div className="mb-4 bg-white border border-pink-100 p-4 rounded-3xl shadow-inner animate-fade-in">
            <p className="text-[10px] text-pink-300 font-bold mb-3 uppercase tracking-wider">管理你的专属学习标签</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {userTags.map(tag => (
                <div key={tag.id} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${tag.color}`}>
                  <span>{tag.icon} {tag.label}</span>
                  <button onClick={() => deleteTag(tag.id)} className="hover:text-red-600"><XCircle size={14}/></button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input type="text" maxLength={6} value={newTagEmoji} onChange={e => setNewTagEmoji(e.target.value)} className="w-12 text-center bg-gray-50 border border-pink-50 rounded-xl outline-none" placeholder="💊" />
              <input type="text" value={newTagInput} onChange={e => setNewTagInput(e.target.value)} placeholder="新标签名..." className="flex-1 px-3 py-2 bg-gray-50 border border-pink-50 rounded-xl outline-none text-sm" />
              <button onClick={addNewTag} className="bg-pink-400 text-white px-4 py-2 rounded-xl text-sm font-bold">添加</button>
            </div>
          </div>
        )}

        <form onSubmit={addTask} className="mb-4 flex flex-col gap-3">
          <div className="flex gap-2 flex-shrink-0 px-1">
            <input type="text" value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)} placeholder="香香今天想学点什么鸭？" className="flex-1 px-4 py-3 rounded-2xl border border-pink-100 outline-none focus:ring-2 focus:ring-pink-300 shadow-sm bg-white" />
            <button type="submit" className="bg-pink-400 text-white p-3 rounded-2xl shadow-sm transition-transform active:scale-90"> <Plus size={24} /> </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 px-1 custom-scrollbar">
            {userTags.map(tag => (
              <button key={tag.id} type="button" onClick={() => setNewTaskTag(tag.id)} className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${ newTaskTag === tag.id ? 'bg-pink-400 text-white shadow-md scale-105' : 'bg-white text-gray-500 border border-pink-100 hover:bg-pink-50' }`} > {tag.icon} {tag.label} </button>
            ))}
          </div>
        </form>

        <div className="flex-1 overflow-y-auto space-y-3 pb-24 px-1 custom-scrollbar">
          {tasks.length === 0 ? (
            <div className="text-center text-pink-300 mt-10 text-sm">空空如也~ 快来规划今天的学习任务吧！✨</div>
          ) : (
            tasks.map(task => {
              const tag = userTags.find(t => t.id === task.tagId) || userTags[0] || DEFAULT_TAGS[4];
              return (
                <div key={task.id} className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-pink-50 transition-shadow">
                  <div className="flex items-center gap-3 flex-1 overflow-hidden" onClick={() => toggleTask(task.id)}>
                    {task.completed ? <CheckCircle2 className="text-pink-400 flex-shrink-0" size={24} /> : <Circle className="text-gray-200 flex-shrink-0" size={24} />}
                    <div className="flex flex-col overflow-hidden">
                      <span className={`text-base truncate ${task.completed ? 'line-through text-pink-200' : 'text-gray-700'}`}> {task.text} </span>
                      <span className={`text-[10px] w-max px-2 py-0.5 rounded-md mt-1 ${tag.color} opacity-80 font-bold`}> {tag.icon} {tag.label} </span>
                    </div>
                  </div>
                  <button onClick={() => deleteTask(task.id)} className="text-gray-300 hover:text-red-400 p-2"> <Trash2 size={20} /> </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderTimer = () => {
    const progress = ((focusDuration - timeLeft) / focusDuration) * 100;
    return (
      <div className="flex flex-col items-center h-full bg-white p-4 pt-10 overflow-y-auto custom-scrollbar bg-gradient-to-b from-pink-50/50 to-white">
        <h2 className="text-xl font-medium text-pink-500 mb-6 tracking-wide text-center"> {timerState === 'running' ? '🎀 香香正在认真专注中...' : timerState === 'paused' ? '稍作休息，马上回来' : '准备好开始拔剑了吗，香香？'} </h2>
        {timerState === 'idle' && (
          <select className="mb-4 p-3 w-64 flex-shrink-0 bg-white border-2 border-pink-100 rounded-2xl text-center text-gray-700 outline-none focus:border-pink-300 focus:ring-2 focus:ring-pink-100 appearance-none shadow-sm" value={selectedTaskId || ''} onChange={(e) => setSelectedTaskId(e.target.value)} >
            <option value="">-- 请选择要专注的任务 --</option>
            {tasks.filter(t => !t.completed).map(t => ( <option key={t.id} value={t.id}>{t.text}</option> ))}
          </select>
        )}
        {timerState === 'idle' && (
          <div className="flex flex-col items-center gap-3 mb-8 w-72 flex-shrink-0">
            <div className="flex justify-between gap-2 w-full">
              {[25, 45, 60, 120].map(mins => (
                <button key={mins} onClick={() => { setInputHours(Math.floor(mins / 60).toString()); setInputMins((mins % 60).toString()); setFocusDuration(mins * 60); setTimeLeft(mins * 60); }} className={`flex-1 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${ focusDuration === mins * 60 ? 'bg-pink-400 text-white shadow-md scale-105' : 'bg-white text-pink-400 border border-pink-200 hover:bg-pink-50' }`} > {mins >= 60 ? (mins % 60 === 0 ? `${mins/60}h` : `${Math.floor(mins/60)}h${mins%60}m`) : `${mins}m`} </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 w-full bg-pink-50/50 p-2.5 rounded-2xl border border-pink-100">
              <span className="text-pink-500 text-sm font-medium pl-3 flex-shrink-0">自定义:</span>
              <div className="flex items-center gap-3 pr-3 flex-1 justify-end">
                <div className="flex items-center justify-center bg-white px-2 py-1.5 rounded-xl border border-pink-200 shadow-sm w-24">
                  <input type="number" value={inputHours} onChange={(e) => handleCustomTimeChange(e.target.value, inputMins)} style={inputStyle} />
                  <span className="text-pink-400 text-xs font-bold mr-1">时</span>
                </div>
                <div className="flex items-center justify-center bg-white px-2 py-1.5 rounded-xl border border-pink-200 shadow-sm w-24">
                  <input type="number" value={inputMins} onChange={(e) => handleCustomTimeChange(inputHours, e.target.value)} style={inputStyle} />
                  <span className="text-pink-400 text-xs font-bold mr-1">分</span>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="relative w-72 h-72 flex items-center justify-center mb-10 flex-shrink-0">
          <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 288 288">
            <circle cx="144" cy="144" r="136" stroke="#fdf2f8" strokeWidth="8" fill="none" />
            <circle cx="144" cy="144" r="136" stroke="#f472b6" strokeWidth="8" fill="none" strokeDasharray="854" strokeDashoffset={854 - (854 * progress) / 100} className="transition-all duration-300 ease-linear" strokeLinecap="round" />
          </svg>
          <div className={`font-light text-gray-700 tracking-wider font-mono z-10 ${timeLeft >= 3600 ? 'text-5xl' : 'text-7xl'}`}> {formatTime(timeLeft)} </div>
        </div>
        <div className="flex gap-6 mb-8">
          <button onClick={toggleTimer} className={`w-20 h-20 flex items-center justify-center rounded-full shadow-xl text-white transition-transform hover:scale-105 active:scale-90 ${ timerState === 'running' ? 'bg-rose-400' : 'bg-pink-400' }`} >
            {timerState === 'running' ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
          </button>
          {(timerState === 'running' || timerState === 'paused') && (
            <button onClick={stopTimer} className="w-20 h-20 flex items-center justify-center rounded-full shadow-lg bg-white border border-pink-100 text-pink-400 hover:bg-pink-50 transition-transform active:scale-90" > <Square size={28} fill="currentColor" /> </button>
          )}
        </div>
        {timerState === 'running' && (
          <div className="flex gap-3 bg-pink-50/50 p-2 rounded-2xl border border-pink-100 mb-20">
            {Object.entries(NOISES).map(([key, noise]) => (
              <button key={key} onClick={() => setActiveNoise(key)} className={`flex flex-col items-center gap-1 p-2 w-14 rounded-xl transition-all ${ activeNoise === key ? 'bg-pink-400 text-white shadow-md scale-110' : 'text-pink-300 hover:bg-pink-100/50' }`} > {noise.icon} <span className="text-[10px] font-medium">{noise.name}</span> </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderStats = () => {
    const todayStr = getLocalDateString();
    const last7Days = Array.from({length: 7}, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return getLocalDateString(d); }).reverse();
    const statsData = {};
    last7Days.forEach(date => statsData[date] = 0);
    const tagDistribution = {};
    let totalSecs = 0;

    records.forEach(record => {
      if (record.completed) {
        if (statsData[record.date] !== undefined) statsData[record.date] += record.duration;
        const task = tasks.find(t => t.id === record.taskId);
        const tag = userTags.find(t => t.id === (task?.tagId || 'other')) || userTags[0] || DEFAULT_TAGS[4]; 
        tagDistribution[tag.label] = (tagDistribution[tag.label] || 0) + record.duration;
        totalSecs += record.duration;
      }
    });

    const maxDuration = Math.max(...Object.values(statsData), 1);
    const pieColors = ['#f472b6', '#fb7185', '#e879f9', '#c084fc', '#818cf8', '#fbbf24'];
    let cumPercent = 0;
    const pieSegments = Object.entries(tagDistribution).sort((a, b) => b[1] - a[1]).map(([name, dur], i) => {
      const per = (dur / totalSecs) * 100;
      const start = cumPercent; cumPercent += per;
      return { name, percent: Math.round(per), duration: dur, color: pieColors[i % pieColors.length], grad: `${pieColors[i % pieColors.length]} ${start}% ${cumPercent}%` };
    });

    const totalHours = Math.floor(totalSecs / 3600);
    const totalMinutes = Math.floor((totalSecs % 3600) / 60);

    return (
      <div className="flex flex-col h-full bg-pink-50/30 overflow-hidden">
        {/* 固定头部：标题与头像卡片 */}
        <div className="p-6 pt-12 bg-pink-50/30 flex-shrink-0 z-20">
          <h2 className="text-2xl font-bold mb-6 text-pink-600"> 📊 香香的努力足迹 </h2>
          <div className="flex flex-col items-center bg-white p-5 rounded-3xl shadow-sm border border-pink-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-16 bg-gradient-to-b from-pink-100/50 to-transparent"></div>
            <div className="w-24 h-24 rounded-full border-4 border-white shadow-md overflow-hidden z-10 mb-3 bg-pink-50">
               <img src="/806137402f49dd5d894bc935dc6b118e.jpg" alt="我们" className="w-full h-full object-cover" onError={(e) => { e.target.onerror = null; e.target.src = "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=400"; }} />
            </div>
            <div className="text-center z-10 text-gray-800">
              <h3 className="font-bold text-lg mb-1">从小到大，一直陪着你鸭！</h3>
              <p className="text-xs text-pink-500 bg-pink-50 px-3 py-1 rounded-full inline-block"> "梦想不负每一个努力的清晨。🏃‍♀️✨" </p>
            </div>
          </div>
        </div>

        {/* 滑动区域：头像以下的内容 */}
        <div className="flex-1 overflow-y-auto px-6 pb-24 custom-scrollbar">
          <div className="bg-gradient-to-r from-pink-400 to-rose-400 p-6 rounded-3xl shadow-md text-white mb-6 relative overflow-hidden min-h-[120px] flex flex-col justify-center">
            <div className="absolute -right-4 -top-4 opacity-20"> <Timer size={100} /> </div>
            <div className="relative z-10 w-full">
              <div className="text-pink-100 text-sm mb-2 font-medium opacity-90">累计专注总时长</div>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-3xl sm:text-4xl font-black tracking-tight">{totalHours}</span>
                <span className="text-sm sm:text-base font-bold text-pink-100 mr-2">小时</span>
                <span className="text-3xl sm:text-4xl font-black tracking-tight">{totalMinutes}</span>
                <span className="text-sm sm:text-base font-bold text-pink-100">分钟</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-pink-100">
                  <div className="text-pink-400 text-xs mb-1 font-medium">今日专注</div>
                  <div className="text-3xl font-bold text-gray-800 mt-1"> {records.filter(r => r.completed && r.date === todayStr).length} <span className="text-sm font-normal text-pink-500">次</span> </div>
              </div>
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-rose-100">
                  <div className="text-rose-400 text-xs mb-1 font-medium">今日放弃</div>
                  <div className="text-3xl font-bold text-gray-800 mt-1"> {records.filter(r => !r.completed && r.date === todayStr).length} <span className="text-sm font-normal text-rose-300">次</span> </div>
              </div>
          </div>

          <div className="flex bg-white rounded-xl p-1 shadow-sm mb-6 border border-pink-50">
            <button onClick={() => setChartType('bar')} className={`flex-1 flex justify-center items-center gap-2 py-2 rounded-lg text-sm transition-all ${chartType === 'bar' ? 'bg-pink-100 text-pink-600 font-medium' : 'text-gray-400'}`} > <BarChart2 size={16} /> 每日专注 </button>
            <button onClick={() => setChartType('pie')} className={`flex-1 flex justify-center items-center gap-2 py-2 rounded-lg text-sm transition-all ${chartType === 'pie' ? 'bg-pink-100 text-pink-600 font-medium' : 'text-gray-400'}`} > <PieChart size={16} /> 任务分布 </button>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100 mb-8 min-h-[280px]">
            {chartType === 'bar' ? (
              <>
                <h3 className="text-pink-400 text-xs mb-4 font-medium text-center tracking-wider">近 7 天专注时长 (分钟)</h3>
                <div className="flex items-end justify-between h-48 px-2">
                  {last7Days.map(date => { 
                    const mins = Math.round(statsData[date] / 60); 
                    const h = Math.max((statsData[date] / maxDuration) * 100, 2); 
                    return ( <div key={date} className="flex flex-col items-center w-8 group relative"> <div className="absolute -top-6 text-[10px] text-pink-500 font-bold opacity-0 group-hover:opacity-100">{mins}m</div> <div className="w-full bg-pink-50 rounded-t-lg relative flex justify-center overflow-hidden"> <div className="absolute bottom-0 w-full bg-gradient-to-t from-rose-400 to-pink-400 rounded-t-lg transition-all duration-700" style={{ height: `${h}%` }} ></div> </div> <div className="text-[9px] text-gray-400 mt-2 rotate-45 origin-left whitespace-nowrap">{date.split('-').slice(1).join('/')}</div> </div> );
                  })}
                </div>
              </>
            ) : (
              <>
                <h3 className="text-pink-400 text-xs mb-4 font-medium text-center tracking-wider">科目时长占比统计</h3>
                {pieSegments.length === 0 ? <div className="h-48 flex items-center justify-center text-pink-200 text-sm">还没有专注记录鸭~</div> : (
                  <div className="flex flex-col items-center gap-6">
                    <div className="w-36 h-32 rounded-full shadow-inner border-4 border-pink-50 flex-shrink-0" style={{ background: `conic-gradient(${pieSegments.map(s => s.grad).join(', ')})` }} />
                    <div className="w-full space-y-2">
                      {pieSegments.map(seg => ( <div key={seg.name} className="flex items-center justify-between text-xs bg-pink-50/50 p-2 rounded-xl"> <div className="flex items-center gap-2 truncate"> <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }}></span> <span className="text-gray-600 font-medium truncate">{seg.name}</span> </div> <div className="flex gap-3 text-pink-500 font-bold"> <span>{Math.round(seg.duration / 60)}m</span> <span className="opacity-60">{seg.percent}%</span> </div> </div> ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mb-10">
            <h3 className="text-pink-600 font-bold mb-4 flex items-center gap-2 px-1"> <History size={20} /> 专注历史记录 </h3>
            {records.length === 0 ? <div className="bg-white p-8 rounded-3xl text-center text-gray-300 text-sm border border-pink-50"> 暂时还没有记录哦~ </div> : (
              <div className="space-y-3 px-1">
                {records.map(record => {
                  const task = tasks.find(t => t.id === record.taskId);
                  const tag = userTags.find(t => t.id === (task?.tagId || 'other')) || userTags[0] || DEFAULT_TAGS[4];
                  return (
                    <div key={record.id} className="bg-white p-4 rounded-2xl shadow-sm border border-pink-50 flex items-center justify-between animate-fade-in hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className={`p-2 rounded-full flex-shrink-0 ${record.completed ? 'bg-pink-100 text-pink-500' : 'bg-rose-50 text-rose-300'}`}> {record.completed ? <Award size={18} /> : <XCircle size={18} />} </div>
                        <div className="overflow-hidden">
                          <div className="flex items-center gap-2 overflow-hidden"> <span className="text-sm font-bold text-gray-700 truncate">{task?.text || '自由专注'}</span> <span className={`text-[9px] px-1.5 py-0.5 rounded-md ${tag.color} font-bold flex-shrink-0`}>{tag.label}</span> </div>
                          <div className="text-[10px] text-gray-400 mt-0.5"> {record.date} · {Math.round(record.duration / 60)} 分钟 · {record.completed ? '已完成' : '已放弃'} </div>
                        </div>
                      </div>
                      <button onClick={() => deleteRecord(record.id)} className="text-gray-200 hover:text-rose-400 p-2 transition-colors"> <Trash2 size={18} /> </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-[100dvh] max-w-md md:max-w-xl mx-auto md:h-[90vh] md:my-[5vh] bg-white md:border md:border-pink-200 md:rounded-[40px] md:shadow-2xl overflow-hidden flex flex-col relative font-sans text-gray-900 selection:bg-pink-100 transition-all">
      <div className="flex-1 overflow-hidden pb-16">
        {activeTab === 'tasks' && renderTasks()}
        {activeTab === 'timer' && renderTimer()}
        {activeTab === 'stats' && renderStats()}
      </div>
      <div className="absolute bottom-0 w-full h-20 bg-white/90 border-t border-pink-100 flex justify-around items-center px-4 pb-4 backdrop-blur-md z-30">
        <button onClick={() => setActiveTab('tasks')} className={`flex flex-col items-center gap-1 w-16 transition-all ${activeTab === 'tasks' ? 'text-pink-500 scale-110 font-bold' : 'text-gray-300'}`} > <ListTodo size={24} /> <span className="text-[10px]">清单</span> </button>
        <button onClick={() => setActiveTab('timer')} className={`flex flex-col items-center gap-1 w-16 transition-all ${activeTab === 'timer' ? 'text-pink-500 scale-110 font-bold' : 'text-gray-300'}`} > <Timer size={24} /> <span className="text-[10px]">专注</span> </button>
        <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1 w-16 transition-all ${activeTab === 'stats' ? 'text-pink-500 scale-110 font-bold' : 'text-gray-300'}`} > <BarChart2 size={24} /> <span className="text-[10px]">统计</span> </button>
      </div>

      {showCompletionModal && (
        <div className="absolute inset-0 z-[60] bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center p-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-[32px] p-8 flex flex-col items-center text-center shadow-2xl">
            <div className="w-20 h-20 bg-pink-100 text-pink-500 rounded-full flex items-center justify-center mb-4 border-4 border-pink-50 animate-pulse"> <Award size={40} /> </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-2"> <PartyPopper className="text-amber-400" /> 恭喜香香！ </h2>
            <p className="text-gray-500 mb-6 text-sm"> 你刚刚专注了 <strong className="text-pink-500 text-lg">{Math.round(completedData.duration / 60)}</strong> 分钟！ </p>
            <div className="w-full bg-pink-50 rounded-2xl p-4 mb-8 text-left border border-pink-100">
              <p className="text-[10px] text-pink-400 mb-1 font-bold uppercase">已为你自动打卡任务</p>
              <p className="font-medium text-pink-600 line-clamp-2">{completedData.taskName}</p>
            </div>
            <button onClick={() => setShowCompletionModal(false)} className="w-full py-4 bg-gradient-to-r from-pink-400 to-rose-400 text-white rounded-2xl font-bold shadow-md active:scale-95 transition-transform" > 太棒啦，继续加油！ </button>
          </div>
        </div>
      )}

      {showRestModal && !showCompletionModal && (
        <div className="absolute inset-0 z-50 bg-pink-50/95 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center">
          <div className="w-32 h-32 mb-6 bg-white rounded-full flex items-center justify-center shadow-lg animate-bounce border-4 border-pink-200"> <Coffee size={64} className="text-pink-400" /> </div>
          <h2 className="text-3xl font-bold text-pink-600 mb-4 text-center">辛苦啦，必须休息！</h2>
          <p className="text-pink-500 mb-8 font-medium bg-white px-4 py-2 rounded-2xl border border-pink-100 text-sm"> "为了陪我走得更远，请喝口水休息一下吧！" </p>
          <div className="text-6xl font-mono font-light text-pink-600 mb-12"> {formatTime(restTimeLeft)} </div>
          <button onClick={() => setShowRestModal(false)} className="text-sm text-pink-400 underline font-medium" > 提前结束休息 </button>
        </div>
      )}
    </div>
  );
}