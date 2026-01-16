
import React, { useState } from 'react';
import { AppMode } from './types';
import Layout from './components/Layout';
import ChatWindow from './components/ChatWindow';
import LiveVoice from './components/LiveVoice';
import ImageGenerator from './components/ImageGenerator';
import TaskManager from './components/TaskManager';
import Account from './components/Account';
import Settings from './components/Settings';

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<AppMode>(AppMode.CHAT);

  const renderContent = () => {
    switch (activeMode) {
      case AppMode.CHAT: return <ChatWindow />;
      case AppMode.VOICE: return <LiveVoice />;
      case AppMode.IMAGE: return <ImageGenerator />;
      case AppMode.TASKS: return <TaskManager />;
      case AppMode.ACCOUNT: return <Account />;
      case AppMode.SETTINGS: return <Settings />;
      default: return <ChatWindow />;
    }
  };

  return (
    <Layout activeMode={activeMode} setMode={setActiveMode}>
      {renderContent()}
    </Layout>
  );
};

export default App;
