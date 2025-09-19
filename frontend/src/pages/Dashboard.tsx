import { useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Shield, School, Bot } from 'lucide-react';
import VerificationManagement from '../components/dashboard/VerificationManagement';
import AdminManagement from '../components/dashboard/AdminManagement';
import SchoolManagement from '../components/dashboard/SchoolManagement';

const DiscordBotStatus = lazy(() => import('../components/dashboard/DiscordBotStatus'));

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('verification');

  const tabs = [
    { id: 'verification', name: 'Verification', icon: CheckCircle },
    { id: 'schools', name: 'School & Team Management', icon: School },
    { id: 'discord', name: 'Discord Bot', icon: Bot },
    { id: 'admin', name: 'Admin Management', icon: Shield }
  ];



  const renderContent = () => {
    switch (activeTab) {
      case 'verification':
        return <VerificationManagement />;
      case 'schools':
        return <SchoolManagement />;
      case 'discord':
        return (
          <Suspense fallback={<div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>}>
            <DiscordBotStatus />
          </Suspense>
        );
      case 'admin':
        return <AdminManagement />;
      default:
        return <VerificationManagement />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-sm">BH</span>
              </div>
              <h1 className="text-lg sm:text-xl font-semibold text-gray-900">Admin Dashboard</h1>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="hidden sm:block text-sm text-gray-500">
                Welcome, Admin
              </div>
              <button
                onClick={() => {
                  localStorage.removeItem('admin_token');
                  localStorage.removeItem('admin_user');
                  navigate('/');
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors"
              >
                <span className="hidden sm:inline">Logout</span>
                <span className="sm:hidden">ออก</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Tabs */}
        <div className="mb-6 sm:mb-8">
          <nav className="flex flex-wrap gap-2 sm:gap-4 lg:gap-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-1 sm:space-x-2 py-2 px-2 sm:px-1 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">{tab.name}</span>
                <span className="sm:hidden">
                  {tab.name === 'Verification' ? 'ยืนยัน' :
                   tab.name === 'School & Team Management' ? 'โรงเรียน' :
                   tab.name === 'Discord Bot' ? 'บอท' :
                   tab.name === 'Admin Management' ? 'แอดมิน' : tab.name}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        {renderContent()}
      </div>
    </div>
  );
};

export default Dashboard;
