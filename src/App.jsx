import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Home,
  Utensils,
  Code2,
  Settings,
  Plus,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Target,
  ChevronRight,
  Download,
  RefreshCw,
  Coffee,
  Zap,
  X,
  TrendingUp,
  Sun,
  Moon,
  BookOpen,
  Sparkles,
  LogOut,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { getAdultBmiCategory } from './bmi';
import { trackerSchema } from './tracker-schema';
import { createSaveQueue } from './save-queue';
import { getGreeting } from './greeting';

// ==========================================
// INITIAL DATA & CONSTANTS
// ==========================================

const QUICK_ADD_FOODS = [
  { id: 'whey', name: 'Whey Protein Isolate', protein: 25, calories: 110, emoji: '🥤' },
  { id: 'egg-whole', name: '1 Whole Egg', protein: 6, calories: 70, emoji: '🥚' },
  { id: 'egg-whites', name: '3 Egg Whites', protein: 11, calories: 51, emoji: '🍳' },
  { id: 'grilled-chicken', name: 'Grilled Chicken 150g', protein: 40, calories: 240, emoji: '🍗' },
  { id: 'nei-podi-kozhi', name: 'Chicken / Nei Podi Kozhi', protein: 30, calories: 280, emoji: '🍛' },
  { id: 'curd-dosa', name: 'Curd / Dosa Meal', protein: 8, calories: 260, emoji: '🥞' },
];

const INITIAL_CHECKLIST = [
  // Core Java
  { id: 'java-1', category: 'Core Java', title: 'HashMap internals, equals() & hashCode()', completed: false },
  { id: 'java-2', category: 'Core Java', title: 'Collections Framework (List, Set, Map)', completed: false },
  { id: 'java-3', category: 'Core Java', title: 'ThreadLocal & parallel WebDriver safety', completed: false },
  { id: 'java-4', category: 'Core Java', title: 'Multithreading, ExecutorService & Locks', completed: false },
  { id: 'java-5', category: 'Core Java', title: 'Java 8+ Streams, Lambdas & Optionals', completed: false },
  // Automation Frameworks
  { id: 'auto-1', category: 'Automation Frameworks', title: 'Selenium WebDriver (Waits, StaleElement, POM)', completed: false },
  { id: 'auto-2', category: 'Automation Frameworks', title: 'Karate DSL API testing & JSON schema checks', completed: false },
  { id: 'auto-3', category: 'Automation Frameworks', title: 'Playwright w/ TypeScript (Fixtures, Auto-wait)', completed: false },
  // DSA & Coding
  { id: 'dsa-1', category: 'DSA & Coding', title: 'Two Pointers pattern problems', completed: false },
  { id: 'dsa-2', category: 'DSA & Coding', title: 'Sliding Window (fixed & variable)', completed: false },
  { id: 'dsa-3', category: 'DSA & Coding', title: 'String manipulation & Regex parsing', completed: false },
  { id: 'dsa-4', category: 'DSA & Coding', title: 'Hash Maps & Frequency counters', completed: false },
  { id: 'dsa-5', category: 'DSA & Coding', title: 'Stacks & Queues (Valid Parentheses, etc.)', completed: false },
  // SQL & Databases
  { id: 'sql-1', category: 'SQL & Databases', title: 'INNER, LEFT, RIGHT, FULL & SELF Joins', completed: false },
  { id: 'sql-2', category: 'SQL & Databases', title: 'GROUP BY, HAVING & Aggregations', completed: false },
  { id: 'sql-3', category: 'SQL & Databases', title: 'Subqueries & Common Table Expressions (CTEs)', completed: false },
  { id: 'sql-4', category: 'SQL & Databases', title: 'Window Functions (ROW_NUMBER, RANK, DENSE_RANK)', completed: false },
  // System Design & AI Testing
  { id: 'sys-1', category: 'System Design & AI Testing', title: 'CI/CD Pipeline integration & Test Reporting', completed: false },
  { id: 'sys-2', category: 'System Design & AI Testing', title: 'Scalable Parallel Test Execution Grid', completed: false },
  { id: 'sys-3', category: 'System Design & AI Testing', title: 'AI / LLM Testing strategies & Evals', completed: false },
];

const CATEGORIES = [
  'Core Java',
  'Automation Frameworks',
  'DSA & Coding',
  'SQL & Databases',
  'System Design & AI Testing',
];

const TIMER_PRESETS = [
  { id: 'focus-25', label: '25m Focus', minutes: 25, type: 'focus' },
  { id: 'deep-45', label: '45m Deep', minutes: 45, type: 'focus' },
  { id: 'break-5', label: '5m Break', minutes: 5, type: 'break' },
];

const INITIAL_NOTES = '• HashMap: equals() & hashCode() contract — if two objects are equal, they MUST have the same hashCode.\n• Selenium: Prefer WebDriverWait + ExpectedConditions over Thread.sleep().';

const BMI_CATEGORY_STYLES = {
  Underweight: 'bg-red-700 text-white',
  'Healthy weight': 'bg-emerald-700 text-white',
  Overweight: 'bg-amber-300 text-zinc-950',
  Obesity: 'bg-red-700 text-white',
};

const BMI_GUIDANCE = {
  Underweight: 'Regular, balanced meals can support your wellbeing. If you have concerns about your weight or recent changes, speak with a healthcare professional or registered dietitian.',
  'Healthy weight': 'Keep up balanced meals and movement you enjoy. BMI is only one measure and does not reflect muscle mass or overall health.',
  Overweight: 'Focus on sustainable habits, such as balanced meals and movement you enjoy. A healthcare professional can help you understand your BMI in context.',
  Obesity: 'BMI alone cannot diagnose health issues. Consider discussing your results with a healthcare professional or registered dietitian for guidance tailored to you.',
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Today', fullLabel: 'Daily Overview', icon: Home },
  { id: 'protein', label: 'Protein', fullLabel: 'Protein Tracker', icon: Utensils },
  { id: 'prep', label: 'Prep', fullLabel: 'SDET Interview Prep', icon: Code2 },
  { id: 'settings', label: 'Settings', fullLabel: 'Settings & Data', icon: Settings },
];

const getDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const getTodayKey = () => getDateKey(new Date());

const getLast7Days = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      dateKey: getDateKey(d),
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
    });
  }
  return days;
};

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const formatTimestamp = (date) => {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

// ==========================================
// REUSABLE UI COMPONENTS
// ==========================================

const CircularProgress = ({
  value,
  max,
  size = 148,
  strokeWidth = 12,
  color = '#10b981',
  trackColor = '#27272a',
  children,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(Math.max(value / (max || 1), 0), 1);
  const offset = circumference - pct * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
};

// ==========================================
// MAIN APP COMPONENT
// ==========================================

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  // Theme State
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Settings State
  const [proteinTarget, setProteinTarget] = useState(140);
  const [studyGoalMinutes, setStudyGoalMinutes] = useState(90);

  // Protein State
  const [proteinLogs, setProteinLogs] = useState([]);

  // Custom Food Form
  const [foodName, setFoodName] = useState('');
  const [foodProtein, setFoodProtein] = useState('');
  const [foodCalories, setFoodCalories] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');

  // Interview Prep State
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('Core Java');
  const [dailyStudy, setDailyStudy] = useState({});
  const [todayKey, setTodayKey] = useState(getTodayKey);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [quickNotes, setQuickNotes] = useState(INITIAL_NOTES);

  // Focus Timer State
  const [timerPreset, setTimerPreset] = useState(TIMER_PRESETS[0]);
  const [timeLeft, setTimeLeft] = useState(TIMER_PRESETS[0].minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState('Core Java');
  const [storageMode, setStorageMode] = useState('loading');
  const [storageStatus, setStorageStatus] = useState('loading');
  const [storageMessage, setStorageMessage] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const saveQueueRef = useRef(null);
  const initialThemeRef = useRef(isDark);
  const [authStatus, setAuthStatus] = useState('checking');
  const [authError, setAuthError] = useState('');
  const [authAttempt, setAuthAttempt] = useState(0);
  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [accountUsername, setAccountUsername] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const trackerData = useMemo(() => ({
    schemaVersion: 1,
    isDark,
    proteinTarget,
    studyGoalMinutes,
    proteinLogs,
    checklist,
    quickNotes,
    heightCm,
    weightKg,
    dailyStudy,
    timerPresetId: timerPreset.id,
    selectedTopic,
  }), [isDark, proteinTarget, studyGoalMinutes, proteinLogs, checklist, quickNotes, heightCm, weightKg, dailyStudy, timerPreset, selectedTopic]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTodayKey(getDateKey(now));
      setCurrentTime(now);
    };
    const timer = setInterval(updateTime, 60000);
    document.addEventListener('visibilitychange', updateTime);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', updateTime);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not check the login service.');
        const result = await response.json();
        if (typeof result.authenticated !== 'boolean' ||
          (result.authenticated && (typeof result.username !== 'string' || !result.username))) {
          throw new Error('Invalid login response.');
        }
        setAccountUsername(result.authenticated ? result.username : '');
        setAuthStatus(result.authenticated ? 'authenticated' : 'guest');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setAuthError('Cannot reach the login service. Start the database and backend, then try again.');
          setAuthStatus('unavailable');
        }
      });
    return () => controller.abort();
  }, [authAttempt]);

  useEffect(() => {
    if (authStatus !== 'authenticated') return;
    const controller = new AbortController();
    let active = true;
    async function load() {
      try {
        const response = await fetch('/api/tracker', { signal: controller.signal });
        if (response.status === 401) {
          if (active) {
            setAuthError('Your session expired. Please sign in again.');
            setAccountUsername('');
            setAuthStatus('guest');
          }
          return;
        }
        if (!response.ok) throw new Error('Could not load tracker data. Check the backend and database.');
        const result = await response.json();
        if (!Number.isSafeInteger(result.version) || result.version < 0 ||
          (result.data === null ? result.version !== 0 : result.version === 0)) {
          throw new Error('The database returned an invalid tracker version.');
        }
        const data = result.data === null ? null : trackerSchema.parse(result.data);
        if (!active) return;
        if (data) {
          setIsDark(data.isDark);
          setProteinTarget(data.proteinTarget);
          setStudyGoalMinutes(data.studyGoalMinutes);
          setProteinLogs(data.proteinLogs);
          setChecklist(data.checklist);
          setQuickNotes(data.quickNotes);
          setHeightCm(data.heightCm);
          setWeightKg(data.weightKg);
          setDailyStudy(data.dailyStudy);
          const preset = TIMER_PRESETS.find((item) => item.id === data.timerPresetId);
          setTimerPreset(preset);
          setTimeLeft(preset.minutes * 60);
          setSelectedTopic(data.selectedTopic);
        } else {
          setIsDark(initialThemeRef.current);
          setProteinTarget(140);
          setStudyGoalMinutes(90);
          setProteinLogs([]);
          setChecklist(INITIAL_CHECKLIST);
          setQuickNotes(INITIAL_NOTES);
          setHeightCm('');
          setWeightKg('');
          setDailyStudy({});
          setTimerPreset(TIMER_PRESETS[0]);
          setTimeLeft(TIMER_PRESETS[0].minutes * 60);
          setSelectedTopic('Core Java');
        }
        saveQueueRef.current = createSaveQueue({
          version: result.version,
          savedData: data,
          onStatus: (status, message = '') => {
            if (active) {
              setStorageStatus(status);
              setStorageMessage(message);
            }
          },
          save: async (nextData, version) => {
            trackerSchema.parse(nextData);
            const saveResponse = await fetch('/api/tracker', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ version, data: nextData }),
            });
            if (!saveResponse.ok) {
              const error = new Error(saveResponse.status === 409
                ? 'Data changed in another tab or device. Your edits have not been saved.'
                : saveResponse.status === 401
                  ? 'Your session expired. Export unsaved changes, then sign in again.'
                  : 'Could not save your changes. Check the backend and database.');
              error.conflict = saveResponse.status === 409;
              throw error;
            }
            const saved = await saveResponse.json();
            if (!Number.isSafeInteger(saved.version) || saved.version !== version + 1) {
              throw new Error('The server returned an invalid save version. Reload before editing again.');
            }
            return saved.version;
          },
        });
        setStorageStatus(data ? 'saved' : 'pending');
        setStorageMessage('');
        setStorageMode('database');
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setStorageMessage('Could not load the database. Start the backend and check DATABASE_URL.');
          setStorageMode('load-error');
        }
      }
    }
    load();
    return () => {
      active = false;
      controller.abort();
      saveQueueRef.current?.dispose();
      saveQueueRef.current = null;
    };
  }, [loadAttempt, authStatus]);

  useEffect(() => {
    if (storageMode === 'database') saveQueueRef.current?.schedule(trackerData);
  }, [storageMode, trackerData]);

  useEffect(() => {
    if (storageMode === 'loading' || storageMode === 'load-error' ||
      (storageMode === 'database' && storageStatus === 'saved')) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [storageMode, storageStatus]);

  const updateDailyStudy = (key, value) => {
    const date = getTodayKey();
    setDailyStudy((previous) => {
      const day = previous[date] || { studyMinutes: 0, topicsChecked: 0 };
      return { ...previous, [date]: { ...day, [key]: typeof value === 'function' ? value(day[key]) : value } };
    });
  };
  const studyMinutesToday = dailyStudy[todayKey]?.studyMinutes || 0;
  const topicsCheckedToday = dailyStudy[todayKey]?.topicsChecked || 0;
  const setStudyMinutesToday = (value) => updateDailyStudy('studyMinutes', value);
  const setTopicsCheckedToday = (value) => updateDailyStudy('topicsChecked', value);

  const clearPrivateState = () => {
    saveQueueRef.current?.dispose();
    setAccountUsername('');
    setIsRunning(false);
    setProteinLogs([]);
    setFoodName('');
    setFoodProtein('');
    setFoodCalories('');
    setChecklist(INITIAL_CHECKLIST);
    setSelectedCategory('All');
    setNewTaskTitle('');
    setNewTaskCategory('Core Java');
    setDailyStudy({});
    setQuickNotes(INITIAL_NOTES);
    setHeightCm('');
    setWeightKg('');
    setProteinTarget(140);
    setStudyGoalMinutes(90);
    setTimerPreset(TIMER_PRESETS[0]);
    setTimeLeft(TIMER_PRESETS[0].minutes * 60);
    setSelectedTopic('Core Java');
    setActiveTab('dashboard');
    setToast(null);
    setConfirmModal(null);
    setStorageMode('loading');
    setStorageStatus('loading');
    setStorageMessage('');
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) {
        const result = response.headers.get('content-type')?.includes('application/json') ? await response.json() : {};
        throw new Error(result.error || 'Could not sign in. Please try again.');
      }
      const result = await response.json();
      if (result.authenticated !== true || typeof result.username !== 'string' || !result.username) {
        throw new Error('The login service returned an invalid response.');
      }
      setAccountUsername(result.username);
      setStorageMode('loading');
      setAuthStatus('authenticated');
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setPassword('');
      setSigningIn(false);
    }
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const result = response.headers.get('content-type')?.includes('application/json') ? await response.json() : {};
      if (!response.ok) throw new Error(result.error || 'Could not create the account. Please try again.');
      if (result.authenticated !== true || typeof result.username !== 'string' || !result.username) {
        throw new Error('The login service returned an invalid response.');
      }
      setAccountUsername(result.username);
      setAuthMode('login');
      setStorageMode('loading');
      setAuthStatus('authenticated');
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setPassword('');
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    if (storageStatus !== 'saved' && !window.confirm('Some changes are not saved. Sign out and discard them?')) return;
    setAuthError('');
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Could not sign out. Please try again.');
      clearPrivateState();
      setUsername('');
      setPassword('');
      setAuthStatus('guest');
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const showToast = (message, accent = 'emerald') => {
    setToast({ message, accent });
    setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => {
      if (timeLeft <= 1) {
        setIsRunning(false);
        if (timerPreset.type === 'focus') {
          setStudyMinutesToday((m) => m + timerPreset.minutes);
          showToast(`Logged +${timerPreset.minutes}m focus on ${selectedTopic}!`, 'indigo');
        } else {
          showToast('Break finished! Ready for next sprint.', 'indigo');
        }
        setTimeLeft(timerPreset.minutes * 60);
      } else {
        setTimeLeft(timeLeft - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [isRunning, timerPreset, selectedTopic, timeLeft]);

  const handleSelectPreset = (preset) => {
    setIsRunning(false);
    setTimerPreset(preset);
    setTimeLeft(preset.minutes * 60);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setTimeLeft(timerPreset.minutes * 60);
  };

  // Protein Calculations
  const todaysProteinLogs = useMemo(
    () =>
      proteinLogs
        .filter((entry) => entry.dateKey === todayKey)
        .sort((a, b) => b.timestamp - a.timestamp),
    [proteinLogs, todayKey]
  );

  const totalProteinToday = useMemo(
    () => todaysProteinLogs.reduce((sum, entry) => sum + Number(entry.protein || 0), 0),
    [todaysProteinLogs]
  );

  const totalCaloriesToday = useMemo(
    () => todaysProteinLogs.reduce((sum, entry) => sum + Number(entry.calories || 0), 0),
    [todaysProteinLogs]
  );

  const proteinRemaining = Math.max(proteinTarget - totalProteinToday, 0);
  const proteinPercentage = Math.min(Math.round((totalProteinToday / (proteinTarget || 1)) * 100), 100);
  const height = Number(heightCm);
  const weight = Number(weightKg);
  const bmi = height > 0 && weight > 0 ? weight / (height / 100) ** 2 : null;
  const validBmi = bmi !== null && Number.isFinite(bmi) && bmi > 0;
  const bmiCategory = validBmi ? getAdultBmiCategory(bmi) : null;
  const invalidBmiInput = (heightCm !== '' && (!Number.isFinite(height) || height <= 0))
    || (weightKg !== '' && (!Number.isFinite(weight) || weight <= 0))
    || (bmi !== null && !validBmi);

  // History Chart Data
  const chartData = useMemo(() => {
    return getLast7Days().map((d) => ({
      name: d.label,
      protein: proteinLogs.filter((entry) => entry.dateKey === d.dateKey).reduce((sum, entry) => sum + entry.protein, 0),
      isToday: d.dateKey === todayKey,
    }));
  }, [proteinLogs, todayKey]);

  const handleAddProtein = (name, protein, calories = '') => {
    const newEntry = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      protein: Number(protein),
      calories: calories ? Number(calories) : 0,
      timestamp: Date.now(),
      dateKey: todayKey,
    };
    setProteinLogs((prev) => [newEntry, ...prev]);
    showToast(`Added ${name} (+${protein}g)`, 'emerald');
  };

  const handleCustomFoodSubmit = (e) => {
    e.preventDefault();
    if (!foodName.trim() || !foodProtein || Number(foodProtein) <= 0) return;
    handleAddProtein(foodName, foodProtein, foodCalories);
    setFoodName('');
    setFoodProtein('');
    setFoodCalories('');
  };

  const handleDeleteProtein = (id) => {
    setProteinLogs((prev) => prev.filter((item) => item.id !== id));
    showToast('Entry removed', 'zinc');
  };

  const handleToggleTask = (id) => {
    const task = checklist.find((item) => item.id === id);
    if (!task) return;
    setChecklist((prev) => prev.map((item) => item.id === id ? { ...item, completed: !item.completed } : item));
    setTopicsCheckedToday((c) => Math.max(0, task.completed ? c - 1 : c + 1));
  };

  const handleAddCustomTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const task = {
      id: `task-${Date.now()}`,
      category: newTaskCategory,
      title: newTaskTitle.trim(),
      completed: false,
    };
    setChecklist((prev) => [task, ...prev]);
    setNewTaskTitle('');
    showToast(`Added topic to ${newTaskCategory}`, 'indigo');
  };

  const handleDeleteTask = (id) => {
    setChecklist((prev) => prev.filter((t) => t.id !== id));
  };

  const filteredChecklist = useMemo(() => {
    if (selectedCategory === 'All') return checklist;
    return checklist.filter((item) => item.category === selectedCategory);
  }, [checklist, selectedCategory]);

  const completedTotal = checklist.filter((t) => t.completed).length;

  const startSprintFromDashboard = () => {
    handleSelectPreset(TIMER_PRESETS[0]);
    setActiveTab('prep');
    setIsRunning(true);
    showToast('25m Coding Sprint started!', 'indigo');
  };

  const executeResetToday = () => {
    setProteinLogs((prev) => prev.filter((item) => item.dateKey !== todayKey));
    setStudyMinutesToday(0);
    setTopicsCheckedToday(0);
    setConfirmModal(null);
    showToast("Today's logs have been reset", 'zinc');
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: { proteinTarget, studyGoalMinutes, isDark, timerPresetId: timerPreset.id, selectedTopic },
      today: { dateKey: todayKey, studyMinutesToday, topicsCheckedToday, totalProteinToday },
      proteinLogs,
      checklist,
      quickNotes,
      heightCm,
      weightKg,
      dailyStudy,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `protein-sdet-tracker-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported as JSON', 'emerald');
  };

  const formattedDate = currentTime.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const ThemeToggle = () => (
    <button
      onClick={() => setIsDark((prev) => !prev)}
      aria-label="Toggle dark mode"
      className="h-10 w-10 rounded-full bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-amber-300 border border-zinc-300/70 dark:border-zinc-700/60 flex items-center justify-center active:scale-95 transition-all hover:opacity-90 cursor-pointer"
    >
      {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );

  // ==========================================
  // RENDER TABS (RESPONSIVE DESKTOP + MOBILE)
  // ==========================================

  const renderDashboard = () => (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {formattedDate}
          </p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white mt-0.5">
            {getGreeting(currentTime)}, {accountUsername}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Today's Focus</p>
        </div>
        <div className="md:hidden">
          <ThemeToggle />
        </div>
      </div>

      {/* Main 2-Column Bento Grid on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Protein Progress Summary Card */}
        <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Daily Protein</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{proteinRemaining}g remaining today</p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('protein')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 hover:opacity-80 transition-opacity cursor-pointer"
            >
              Details <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 my-auto">
            <CircularProgress
              value={totalProteinToday}
              max={proteinTarget}
              size={140}
              strokeWidth={12}
              color="#10b981"
              trackColor={isDark ? '#27272a' : '#e4e4e7'}
            >
              <span className="text-2xl font-bold text-zinc-900 dark:text-white leading-none">
                {totalProteinToday}g
              </span>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
                of {proteinTarget}g
              </span>
            </CircularProgress>

            <div className="flex-1 space-y-3">
              <div className="bg-zinc-50 dark:bg-zinc-950/60 rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/60">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Completion</p>
                <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{proteinPercentage}%</p>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-950/60 rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/60">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Logged Meals</p>
                <p className="text-xl font-bold text-zinc-900 dark:text-white">{todaysProteinLogs.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Interview Prep Focus Summary Card */}
        <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">SDET Interview Prep</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Goal: {studyGoalMinutes} mins daily</p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('prep')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-0.5 hover:opacity-80 transition-opacity cursor-pointer"
            >
              Open <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-zinc-50 dark:bg-zinc-950/60 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800/60">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 mb-1">
                <Clock className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                <span className="text-xs">Study Time</span>
              </div>
              <p className="text-2xl font-bold text-zinc-900 dark:text-white">
                {studyMinutesToday}
                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 ml-1">min</span>
              </p>
            </div>
            <div className="bg-zinc-50 dark:bg-zinc-950/60 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800/60">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                <span className="text-xs">Checked Today</span>
              </div>
              <p className="text-2xl font-bold text-zinc-900 dark:text-white">
                {topicsCheckedToday}
                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 ml-1">topics</span>
              </p>
            </div>
          </div>

          {/* Study Progress Bar */}
          <div>
            <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
              <span>Daily Study Goal</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {Math.min(Math.round((studyMinutesToday / (studyGoalMinutes || 1)) * 100), 100)}%
              </span>
            </div>
            <div className="h-2.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-blue-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.min((studyMinutesToday / (studyGoalMinutes || 1)) * 100, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions & Desktop Quick-Add Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        <button
          onClick={() => setActiveTab('protein')}
          className="flex flex-col items-start gap-2.5 p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/15 active:scale-[0.98] transition-all text-left cursor-pointer"
        >
          <div className="p-2 rounded-xl bg-emerald-500 text-zinc-950">
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">Log a Meal</p>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80">Open protein log</p>
          </div>
        </button>

        <button
          onClick={startSprintFromDashboard}
          className="flex flex-col items-start gap-2.5 p-4 rounded-3xl bg-indigo-500/10 border border-indigo-500/30 hover:bg-indigo-500/15 active:scale-[0.98] transition-all text-left cursor-pointer"
        >
          <div className="p-2 rounded-xl bg-indigo-500 text-white">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">25m Sprint</p>
            <p className="text-[11px] text-indigo-700 dark:text-indigo-300/80">Start coding timer</p>
          </div>
        </button>

        <button
          onClick={() => handleAddProtein('Whey Protein Isolate', 25, 110)}
          className="hidden lg:flex flex-col items-start gap-2.5 p-4 rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.98] transition-all text-left cursor-pointer"
        >
          <span className="text-xl">🥤</span>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">+1 Whey Scoop</p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">+25g protein</p>
          </div>
        </button>

        <button
          onClick={() => handleAddProtein('Grilled Chicken 150g', 40, 240)}
          className="hidden lg:flex flex-col items-start gap-2.5 p-4 rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.98] transition-all text-left cursor-pointer"
        >
          <span className="text-xl">🍗</span>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">+Grilled Chicken</p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">+40g protein</p>
          </div>
        </button>
      </div>
    </div>
  );

  const renderProteinTracker = () => (
    <div className="space-y-5 pb-6">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Protein Tracker
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Hit {proteinTarget}g daily to fuel recovery
          </p>
        </div>
        <div className="md:hidden">
          <ThemeToggle />
        </div>
      </div>

      {/* Desktop 12-Column Split: Left = Logging & Quick Add, Right = History & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols on desktop) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Progress Overview Card */}
          <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 shadow-sm">
            <div className="flex items-end justify-between mb-3">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Logged Today</p>
                <p className="text-3xl font-bold text-zinc-900 dark:text-white leading-tight">
                  {totalProteinToday}
                  <span className="text-base font-medium text-emerald-600 dark:text-emerald-400 ml-1">
                    / {proteinTarget}g
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Remaining</p>
                <p className="text-lg font-bold text-zinc-800 dark:text-zinc-200">{proteinRemaining}g</p>
              </div>
            </div>
            <div className="h-3 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                style={{ width: `${proteinPercentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>{proteinPercentage}% of daily goal</span>
              <span>{totalCaloriesToday > 0 ? `${totalCaloriesToday} kcal logged` : 'Optional calories'}</span>
            </div>
          </div>

          {/* One-Tap Quick Add Chips */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2.5 px-1">
              One-Tap Quick Add
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {QUICK_ADD_FOODS.map((food) => (
                <button
                  key={food.id}
                  onClick={() => handleAddProtein(food.name, food.protein, food.calories)}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.97] transition-all text-left shadow-sm cursor-pointer"
                >
                  <span className="text-xl shrink-0">{food.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">{food.name}</p>
                    <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      +{food.protein}g protein
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Food Form */}
          <form
            onSubmit={handleCustomFoodSubmit}
            className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 space-y-3 shadow-sm"
          >
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Log Custom Food
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="Food name (e.g., Paneer Bhurji)"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="sm:col-span-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition-colors"
                required
              />
              <input
                type="number"
                min="1"
                step="any"
                placeholder="Protein (g) *"
                value={foodProtein}
                onChange={(e) => setFoodProtein(e.target.value)}
                className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition-colors"
                required
              />
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Calories (opt)"
                value={foodCalories}
                onChange={(e) => setFoodCalories(e.target.value)}
                className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-zinc-950 font-semibold text-sm transition-all cursor-pointer"
            >
              Add Entry
            </button>
          </form>
        </div>

        {/* Right Column (5 cols on desktop) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 space-y-4 shadow-sm">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">BMI Calculator</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Enter your height and weight to see your body mass index.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-zinc-500 dark:text-zinc-400">
                Height (cm)
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full mt-1.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </label>
              <label className="text-xs text-zinc-500 dark:text-zinc-400">
                Weight (kg)
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full mt-1.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </label>
            </div>
            <div aria-live="polite" className={`rounded-2xl p-3 ${bmiCategory ? BMI_CATEGORY_STYLES[bmiCategory] : 'bg-zinc-100 dark:bg-zinc-800'}`}>
              {invalidBmiInput ? (
                <p className="text-xs text-red-600 dark:text-red-400">Enter a valid height and weight greater than zero.</p>
              ) : validBmi ? (
                <div>
                  <p className="text-sm">Your BMI: <span className="font-bold">{bmi.toFixed(1)} kg/m²</span></p>
                  <p className="text-xs font-semibold mt-1">Adult category: {bmiCategory}</p>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Your BMI will appear here.</p>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Categories are for adults 20 and older and use the unrounded BMI. BMI is a screening measure, not a diagnosis.</p>
            {validBmi && (
              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-500" /> Wellness guidance
                </h3>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{BMI_GUIDANCE[bmiCategory]}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">This general guidance is not medical advice.</p>
              </div>
            )}
          </div>

          {/* Today's Logged Entries */}
          <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white mb-3">
              Today's Log ({todaysProteinLogs.length})
            </h2>
            {todaysProteinLogs.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-6">
                No meals logged yet today. Tap a quick-add chip!
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {todaysProteinLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/60"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">{entry.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        {formatTimestamp(entry.timestamp)}
                        {entry.calories > 0 ? ` • ${entry.calories} kcal` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        +{entry.protein}g
                      </span>
                      <button
                        onClick={() => handleDeleteProtein(entry.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 7-Day Consistency Chart */}
          <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> 7-Day Consistency
              </h2>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Target: {proteinTarget}g</span>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 4, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: isDark ? '#a1a1aa' : '#52525b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: isDark ? '#71717a' : '#71717a', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#18181b' : '#ffffff',
                      borderColor: isDark ? '#27272a' : '#e4e4e7',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: isDark ? '#ffffff' : '#18181b',
                    }}
                  />
                  <ReferenceLine y={proteinTarget} stroke="#10b981" strokeDasharray="3 3" strokeOpacity={0.6} />
                  <Bar dataKey="protein" radius={[6, 6, 0, 0]} maxBarSize={28}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.isToday
                            ? '#10b981'
                            : entry.protein >= proteinTarget
                            ? '#059669'
                            : isDark
                            ? '#3f3f46'
                            : '#d4d4d8'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderInterviewPrep = () => (
    <div className="space-y-5 pb-6">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Interview Prep
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {completedTotal} / {checklist.length} topics mastered
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-semibold">
            {studyMinutesToday}m today
          </span>
          <div className="md:hidden">
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Desktop 12-Column Split: Left = Timer & Scratchpad (sticky on desktop), Right = Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
          {/* Pomodoro Focus Timer Card */}
          <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 text-center shadow-sm">
            <div className="flex justify-center gap-1.5 mb-5 bg-zinc-100 dark:bg-zinc-950/70 p-1 rounded-2xl border border-zinc-200 dark:border-zinc-800/60">
              {TIMER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    timerPreset.id === preset.id
                      ? 'bg-indigo-500 text-white shadow'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="my-2">
              <div className="text-5xl font-bold font-mono tracking-tight text-zinc-900 dark:text-white">
                {formatTime(timeLeft)}
              </div>
              <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1.5 flex items-center justify-center gap-1">
                {timerPreset.type === 'break' ? (
                  <>
                    <Coffee className="w-3.5 h-3.5" /> Recharge Break
                  </>
                ) : (
                  <>
                    <Target className="w-3.5 h-3.5" /> Focusing on {selectedTopic}
                  </>
                )}
              </p>
            </div>

            <div className="mt-4 mb-5">
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-indigo-500 transition-colors"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setIsRunning((r) => !r)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm active:scale-[0.97] transition-all cursor-pointer"
              >
                {isRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                {isRunning ? 'Pause' : 'Start'}
              </button>
              <button
                onClick={handleResetTimer}
                className="p-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Scratchpad Notes */}
          <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2 mb-2.5">
              <BookOpen className="w-4 h-4 text-indigo-500 dark:text-indigo-400" /> Quick Scratchpad
            </h2>
            <textarea
              rows={6}
              value={quickNotes}
              onChange={(e) => setQuickNotes(e.target.value)}
              placeholder="Jot down interview takeaways, SQL snippets, or reminders..."
              className="w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-indigo-500 resize-y"
            />
          </div>
        </div>

        {/* Right Column (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-indigo-500 text-white border-indigo-500'
                    : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Add Custom Topic Form */}
          <form
            onSubmit={handleAddCustomTask}
            className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-4 space-y-2.5 shadow-sm"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Add a topic (e.g., LeetCode #146 LRU Cache)"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="flex-1 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
              <select
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value)}
                className="sm:w-44 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-indigo-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-500 text-white text-xs font-semibold hover:bg-indigo-400 transition-colors cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          {/* Checklist Items */}
          <div className="space-y-2">
            {filteredChecklist.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all ${
                  item.completed
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : 'bg-white dark:bg-zinc-900/90 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <button
                  onClick={() => handleToggleTask(item.id)}
                  className="mt-0.5 shrink-0 text-indigo-500 dark:text-indigo-400 cursor-pointer"
                  aria-label="Toggle topic"
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-zinc-400 dark:text-zinc-600" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium leading-snug ${
                      item.completed
                        ? 'line-through text-zinc-400 dark:text-zinc-500'
                        : 'text-zinc-900 dark:text-white'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{item.category}</p>
                </div>
                <button
                  onClick={() => handleDeleteTask(item.id)}
                  className="p-1 text-zinc-400 hover:text-red-500 transition-colors cursor-pointer"
                  aria-label="Delete topic"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-5 pb-6 max-w-2xl">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Settings</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Customize targets & manage data</p>
        </div>
        <div className="md:hidden">
          <ThemeToggle />
        </div>
      </div>

      {/* Appearance Card */}
      <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-white">Appearance</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Currently using {isDark ? 'Dark' : 'Light'} mode
          </p>
        </div>
        <button
          onClick={() => setIsDark((prev) => !prev)}
          className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          Switch to {isDark ? 'Light' : 'Dark'}
        </button>
      </div>

      {/* Daily Targets */}
      <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 space-y-4 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Daily Targets</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
              Protein Target (grams)
            </label>
            <input
              type="number"
              min="20"
              max="350"
              value={proteinTarget}
              onChange={(e) => setProteinTarget(Number(e.target.value) || 0)}
              className="w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
              Daily Study Goal (minutes)
            </label>
            <input
              type="number"
              min="15"
              max="480"
              value={studyGoalMinutes}
              onChange={(e) => setStudyGoalMinutes(Number(e.target.value) || 0)}
              className="w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Data Controls */}
      <div className="rounded-3xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 p-5 space-y-3 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Data Management</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handleExportJSON}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-semibold text-sm hover:bg-emerald-500/20 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export Data (JSON)
          </button>

          <button
            onClick={() => setConfirmModal('reset')}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30 font-semibold text-sm hover:bg-red-500/20 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Reset Today's Logs
          </button>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // MAIN SHELL (SIDEBAR ON DESKTOP, BOTTOM BAR ON MOBILE)
  // ==========================================

  if (authStatus !== 'authenticated') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-100 dark:bg-zinc-950 px-4">
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">
            {authMode === 'signup' ? 'Create your Focus & Fuel account' : 'Sign in to Focus & Fuel'}
          </h1>
          {authError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{authError}</p>}
          {authStatus === 'checking' ? (
            <p role="status" className="text-sm text-zinc-500 dark:text-zinc-400">Checking login...</p>
          ) : authStatus === 'unavailable' ? (
            <button type="button" onClick={() => { setAuthError(''); setAuthStatus('checking'); setAuthAttempt((n) => n + 1); }} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm cursor-pointer">Try again</button>
          ) : (
            <form onSubmit={authMode === 'signup' ? handleSignup : handleLogin} className="space-y-3">
              <label className="block text-xs text-zinc-500 dark:text-zinc-400">
                Username
                <input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={64} pattern="[A-Za-z0-9_.-]+" title="Use letters, numbers, periods, underscores, or hyphens." className="mt-1 w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 text-sm text-zinc-900 dark:text-white" />
              </label>
              <label className="block text-xs text-zinc-500 dark:text-zinc-400">
                Password
                <input type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={authMode === 'signup' ? 12 : undefined} maxLength={256} className="mt-1 w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 text-sm text-zinc-900 dark:text-white" />
              </label>
              <button type="submit" disabled={signingIn} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm cursor-pointer disabled:opacity-60">
                {signingIn ? (authMode === 'signup' ? 'Creating account...' : 'Signing in...') : (authMode === 'signup' ? 'Create account' : 'Sign in')}
              </button>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => { setAuthError(''); setAuthMode(authMode === 'signup' ? 'login' : 'signup'); }}
                className="w-full py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {authMode === 'signup' ? 'Back to sign in' : 'Create account'}
              </button>
              {authMode === 'signup' && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Your tracker data is private to your account. Use at least 12 characters for your password.</p>
              )}
            </form>
          )}
        </div>
      </main>
    );
  }

  if (storageMode === 'loading' || storageMode === 'load-error') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-100 dark:bg-zinc-950 px-4">
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Focus &amp; Fuel</h1>
          {storageMode === 'loading' ? (
            <p role="status" className="text-sm text-zinc-500 dark:text-zinc-400">Loading your tracker...</p>
          ) : (
            <>
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">{storageMessage}</p>
              <button type="button" onClick={() => { setStorageMode('loading'); setLoadAttempt((n) => n + 1); }} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm cursor-pointer">Try again</button>
              <button type="button" onClick={() => setStorageMode('offline')} className="w-full py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold text-sm cursor-pointer">Continue without saving</button>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Without the database, changes will be lost when you leave.</p>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-white transition-colors duration-200 flex">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold shadow-lg">
          {toast.message}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal === 'reset' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">Reset Today?</h3>
              <button
                onClick={() => setConfirmModal(null)}
                className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              This will clear today's protein entries, study minutes, and checked count. Your checklist topics stay intact.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={executeResetToday}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white text-xs font-semibold hover:bg-red-400 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 p-5 justify-between">
        <div className="space-y-6">
          {/* App Brand + Theme Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-white leading-none">Focus & Fuel</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">Keep Pushing</p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ id, fullLabel, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{fullLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Live Mini Summary */}
        <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-zinc-500 dark:text-zinc-400">Protein</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {totalProteinToday}/{proteinTarget}g
              </span>
            </div>
            <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${proteinPercentage}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-zinc-500 dark:text-zinc-400">Study Focus</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {studyMinutesToday}/{studyGoalMinutes}m
              </span>
            </div>
            <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{
                  width: `${Math.min((studyMinutesToday / (studyGoalMinutes || 1)) * 100, 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-64 lg:pl-72">
       <div className="w-full max-w-md md:max-w-none mx-auto px-4 md:px-8 lg:px-10 pt-3 md:pt-6 pb-24 md:pb-10">
          <div className="mb-3 flex items-center justify-between gap-3">
            {authError ? <p role="alert" className="text-xs text-red-600 dark:text-red-400">{authError}</p> : <span />}
            <button
              type="button"
              onClick={handleLogout}
              disabled={storageStatus === 'pending' || storageStatus === 'saving'}
              className="shrink-0 flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
          <div role="status" className="mb-3 rounded-xl bg-zinc-200 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-200">
            {storageMode === 'offline' ? 'Not connected: changes will not be saved.' :
              storageStatus === 'saved' ? 'All changes saved.' :
              storageStatus === 'pending' || storageStatus === 'saving' ? 'Saving changes...' :
              storageMessage || 'Changes could not be saved.'}
            {storageMode === 'database' && storageStatus === 'error' && !storageMessage.startsWith('Your session expired.') && (
              <button type="button" onClick={() => saveQueueRef.current?.retry()} className="ml-2 underline font-semibold cursor-pointer">Retry save</button>
            )}
            {storageMode === 'database' && storageStatus === 'error' && storageMessage.startsWith('Your session expired.') && (
              <button type="button" onClick={() => {
                if (window.confirm('Sign in again and discard unsaved changes? Export them first if needed.')) {
                  clearPrivateState();
                  setAuthError('Your session expired. Please sign in again.');
                  setAuthStatus('guest');
                }
              }} className="ml-2 underline font-semibold cursor-pointer">Sign in again</button>
            )}
            {(storageMode === 'offline' || storageStatus === 'conflict') && (
              <button type="button" onClick={() => {
                if (window.confirm('Reload from the database and discard unsaved changes?')) {
                  setIsRunning(false);
                  setStorageMode('loading');
                  setLoadAttempt((n) => n + 1);
                }
              }} className="ml-2 underline font-semibold cursor-pointer">Reload database</button>
            )}
          </div>
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'protein' && renderProteinTracker()}
          {activeTab === 'prep' && renderInterviewPrep()}
          {activeTab === 'settings' && renderSettings()}
        </div>
      </main>

      {/* Mobile Bottom Tab Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-lg border-t border-zinc-200 dark:border-zinc-800">
        <div className="max-w-md mx-auto flex items-center justify-around px-2 py-2.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center gap-1 px-4 py-1 rounded-2xl transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
