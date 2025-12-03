import { useState } from 'react';
import { Mail } from 'lucide-react';
import EmailComposer from './components/EmailComposer';
import RecipientManager from './components/RecipientManager';
import EmailLogs from './components/EmailLogs';

type Tab = 'compose' | 'recipients' | 'logs';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('compose');
  const [refreshLogs, setRefreshLogs] = useState(0);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'compose', label: 'Compose' },
    { id: 'recipients', label: 'Recipients' },
    { id: 'logs', label: 'Email Logs' },
  ];

  const handleSendComplete = () => {
    setRefreshLogs(prev => prev + 1);
    setActiveTab('logs');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Mail className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-800">
              Automated Email Sender
            </h1>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Send personalized bulk emails with ease. Manage recipients, create templates,
            and track your email campaigns all in one place.
          </p>
        </header>

        <div className="mb-6">
          <div className="flex gap-2 border-b border-gray-200">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-6xl mx-auto">
          {activeTab === 'compose' && (
            <EmailComposer onSendComplete={handleSendComplete} />
          )}
          {activeTab === 'recipients' && <RecipientManager />}
          {activeTab === 'logs' && <EmailLogs key={refreshLogs} />}
        </div>
      </div>
    </div>
  );
}

export default App;
