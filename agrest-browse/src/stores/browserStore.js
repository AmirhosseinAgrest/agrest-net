// src/stores/browserStore.js
import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

const DEFAULT_HOME = 'home.agrest';

const createNewTab = (url = DEFAULT_HOME) => ({
  id: uuidv4(),
  url: url,
  title: 'New Tab',
  loading: false,
  content: null,
  history: [url],
  historyIndex: 0,
  error: null
});

const useBrowserStore = create((set, get) => ({
  tabs: [createNewTab()],
  activeTabId: null,
  

  showSettings: false,
  showBookmarks: false,
  showHistory: false,
  

  globalHistory: [],
  bookmarks: [],

  init: () => {
    const tabs = get().tabs;
    if (tabs.length > 0 && !get().activeTabId) {
      set({ activeTabId: tabs[0].id });
    }
  },
  
  addTab: (url = DEFAULT_HOME) => {
    const newTab = createNewTab(url);
    set(state => ({
      tabs: [...state.tabs, newTab],
      activeTabId: newTab.id
    }));
    return newTab.id;
  },
  
  closeTab: (tabId) => {
    const { tabs, activeTabId } = get();
    if (tabs.length === 1) {
      set(state => ({
        tabs: [createNewTab()]
      }));
      setTimeout(() => {
        set({ activeTabId: get().tabs[0].id });
      }, 0);
      return;
    }
    
    const tabIndex = tabs.findIndex(t => t.id === tabId);
    const newTabs = tabs.filter(t => t.id !== tabId);
    
    let newActiveId = activeTabId;
    if (activeTabId === tabId) {
      newActiveId = tabIndex > 0 ? newTabs[tabIndex - 1].id : newTabs[0].id;
    }
    
    set({
      tabs: newTabs,
      activeTabId: newActiveId
    });
  },
  
  setActiveTab: (tabId) => {
    set({ activeTabId: tabId });
  },
  
  updateTab: (tabId, updates) => {
    set(state => ({
      tabs: state.tabs.map(tab =>
        tab.id === tabId ? { ...tab, ...updates } : tab
      )
    }));
  },
  
  navigate: (tabId, url) => {
    const tab = get().tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    const newHistory = [...tab.history.slice(0, tab.historyIndex + 1), url];
    
    set(state => ({
      tabs: state.tabs.map(t =>
        t.id === tabId ? {
          ...t,
          url,
          loading: true,
          history: newHistory,
          historyIndex: newHistory.length - 1,
          error: null
        } : t
      ),
      globalHistory: [
        { url, timestamp: Date.now(), title: url },
        ...state.globalHistory.slice(0, 99)
      ]
    }));
  },
  
  goBack: (tabId) => {
    const tab = get().tabs.find(t => t.id === tabId);
    if (!tab || tab.historyIndex <= 0) return;
    
    const newIndex = tab.historyIndex - 1;
    const url = tab.history[newIndex];
    
    set(state => ({
      tabs: state.tabs.map(t =>
        t.id === tabId ? {
          ...t,
          url,
          historyIndex: newIndex,
          loading: true
        } : t
      )
    }));
  },
  
  goForward: (tabId) => {
    const tab = get().tabs.find(t => t.id === tabId);
    if (!tab || tab.historyIndex >= tab.history.length - 1) return;
    
    const newIndex = tab.historyIndex + 1;
    const url = tab.history[newIndex];
    
    set(state => ({
      tabs: state.tabs.map(t =>
        t.id === tabId ? {
          ...t,
          url,
          historyIndex: newIndex,
          loading: true
        } : t
      )
    }));
  },
  
  canGoBack: (tabId) => {
    const tab = get().tabs.find(t => t.id === tabId);
    return tab && tab.historyIndex > 0;
  },
  
  canGoForward: (tabId) => {
    const tab = get().tabs.find(t => t.id === tabId);
    return tab && tab.historyIndex < tab.history.length - 1;
  },
  
  addBookmark: (url, title) => {
    set(state => ({
      bookmarks: [
        ...state.bookmarks,
        { id: uuidv4(), url, title, createdAt: Date.now() }
      ]
    }));
  },
  
  removeBookmark: (id) => {
    set(state => ({
      bookmarks: state.bookmarks.filter(b => b.id !== id)
    }));
  },
  
  isBookmarked: (url) => {
    return get().bookmarks.some(b => b.url === url);
  },
  
  toggleSettings: () => set(state => ({ showSettings: !state.showSettings })),
  toggleBookmarks: () => set(state => ({ showBookmarks: !state.showBookmarks })),
  toggleHistory: () => set(state => ({ showHistory: !state.showHistory })),
  
  getActiveTab: () => {
    const { tabs, activeTabId } = get();
    return tabs.find(t => t.id === activeTabId);
  }
}));

export default useBrowserStore;