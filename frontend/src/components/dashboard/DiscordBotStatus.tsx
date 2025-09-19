import { useState, useEffect } from 'react';
import { 
  Bot, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Users, 
  Server,
  RefreshCw,
  AlertCircle,
  Send,
  Settings,
  Trash2,
  Plus,
  BarChart3,
  Activity,
  Shield
} from 'lucide-react';
import { discordService } from '../../services/discordService';
import type { 
  DiscordBotStatus, 
  DiscordGuild, 
  TeamChannelsStatusResponse,
  DiscordBotStats
} from '../../services/discordService';
import DiscordMessageSender from './DiscordMessageSender';

const DiscordBotStatus = () => {
  const [botStatus, setBotStatus] = useState<DiscordBotStatus | null>(null);
  const [botStats, setBotStats] = useState<DiscordBotStats | null>(null);
  const [guilds, setGuilds] = useState<DiscordGuild[]>([]);
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<'status' | 'stats' | 'message' | 'channels'>('status');
  const [teamChannelsStatus, setTeamChannelsStatus] = useState<TeamChannelsStatusResponse | null>(null);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [channelsError, setChannelsError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [teamCount, setTeamCount] = useState(50);
  const [competitionName, setCompetitionName] = useState('การแข่งขันที่');
  const [useOldSystem, setUseOldSystem] = useState(false);
  
  // Operation states
  const [operationLoading, setOperationLoading] = useState<{
    reset: boolean;
    recreate: boolean;
    create: boolean;
  }>({
    reset: false,
    recreate: false,
    create: false
  });
  const [operationProgress, setOperationProgress] = useState<{
    message: string;
    show: boolean;
  }>({
    message: '',
    show: false
  });

  const fetchBotStatus = async () => {
    setLoading(true);
    setError(null);

    try {
      const [statusResponse, guildsResponse] = await Promise.all([
        discordService.getBotStatus(),
        discordService.getGuilds()
      ]);

      if (statusResponse.success && statusResponse.data) {
        setBotStatus(statusResponse.data);
      } else {
        setError(statusResponse.error || 'ไม่สามารถดึงข้อมูลสถานะบอทได้');
      }

      if (guildsResponse.success && guildsResponse.data) {
        setGuilds(guildsResponse.data);
      }

      setLastUpdated(new Date());
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        setError(`คำขอมากเกินไป กรุณารอ ${error.retryAfter || 60} วินาทีก่อนลองใหม่`);
      } else {
        setError('เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์');
      }
      console.error('Discord bot status error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBotStats = async () => {
    setStatsLoading(true);
    try {
      const response = await discordService.getBotStats();
      if (response.success && response.data) {
        setBotStats(response.data);
      }
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        console.warn(`Rate limit hit for bot stats: ${error.retryAfter || 60} seconds`);
      } else {
        console.error('Error fetching bot stats:', err);
      }
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    fetchBotStatus();
    
    // Auto refresh every 30 seconds
    const interval = setInterval(fetchBotStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeTab === 'channels') {
      fetchTeamChannelsStatus();
    } else if (activeTab === 'stats') {
      fetchBotStats();
    }
  }, [activeTab]);

  const formatUptime = (uptime: number) => {
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} วัน ${hours % 24} ชั่วโมง`;
    if (hours > 0) return `${hours} ชั่วโมง ${minutes % 60} นาที`;
    if (minutes > 0) return `${minutes} นาที ${seconds % 60} วินาที`;
    return `${seconds} วินาที`;
  };

  const fetchTeamChannelsStatus = async () => {
    setChannelsLoading(true);
    setChannelsError(null);

    try {
      const response = await discordService.getTeamChannelsStatus();
      if (response.success && response.data) {
        setTeamChannelsStatus(response.data);
      } else {
        setChannelsError(response.error || 'ไม่สามารถดึงข้อมูลสถานะห้องทีมได้');
      }
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        setChannelsError(`คำขอมากเกินไป กรุณารอ ${error.retryAfter || 60} วินาทีก่อนลองใหม่`);
      } else {
        setChannelsError('เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์');
      }
      console.error('Team channels status error:', err);
    } finally {
      setChannelsLoading(false);
    }
  };

  const handleResetAllChannels = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบห้องทีมทั้งหมด? การกระทำนี้ไม่สามารถย้อนกลับได้!')) {
      return;
    }

    setOperationLoading(prev => ({ ...prev, reset: true }));
    setOperationProgress({ message: 'กำลังลบห้องทีมทั้งหมด...', show: true });
    
    try {
      const response = await discordService.resetAllTeamChannels();
      if (response.success && response.data) {
        setOperationProgress({ message: `รีเซ็ตห้องทีมเสร็จสิ้น: ลบ ${response.data.deletedChannels}/${response.data.totalChannels} ทีม`, show: true });
        await fetchTeamChannelsStatus(); // Refresh status
        setTimeout(() => setOperationProgress({ message: '', show: false }), 3000);
      } else {
        setOperationProgress({ message: `เกิดข้อผิดพลาด: ${response.error}`, show: true });
        setTimeout(() => setOperationProgress({ message: '', show: false }), 5000);
      }
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        setOperationProgress({ 
          message: `คำขอมากเกินไป กรุณารอ ${error.retryAfter || 300} วินาทีก่อนลองใหม่`, 
          show: true 
        });
      } else {
        setOperationProgress({ message: 'เกิดข้อผิดพลาดในการรีเซ็ตห้องทีม', show: true });
      }
      setTimeout(() => setOperationProgress({ message: '', show: false }), 5000);
      console.error('Reset channels error:', err);
    } finally {
      setOperationLoading(prev => ({ ...prev, reset: false }));
    }
  };

  const handleRecreateAllChannels = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะสร้างห้องทีมใหม่ทั้งหมด?')) {
      return;
    }

    setOperationLoading(prev => ({ ...prev, recreate: true }));
    setOperationProgress({ message: 'กำลังสร้างห้องทีมใหม่ทั้งหมด...', show: true });
    
    try {
      const response = await discordService.recreateAllTeamChannels();
      if (response.success && response.data) {
        setOperationProgress({ message: `สร้างห้องทีมเสร็จสิ้น: สร้างใหม่ ${response.data.createdChannels}/${response.data.totalTeams} ทีม, ข้าม ${response.data.skippedChannels} ทีม`, show: true });
        await fetchTeamChannelsStatus(); // Refresh status
        setTimeout(() => setOperationProgress({ message: '', show: false }), 3000);
      } else {
        setOperationProgress({ message: `เกิดข้อผิดพลาด: ${response.error}`, show: true });
        setTimeout(() => setOperationProgress({ message: '', show: false }), 5000);
      }
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        setOperationProgress({ 
          message: `คำขอมากเกินไป กรุณารอ ${error.retryAfter || 300} วินาทีก่อนลองใหม่`, 
          show: true 
        });
      } else {
        setOperationProgress({ message: 'เกิดข้อผิดพลาดในการสร้างห้องทีมใหม่', show: true });
      }
      setTimeout(() => setOperationProgress({ message: '', show: false }), 5000);
      console.error('Recreate channels error:', err);
    } finally {
      setOperationLoading(prev => ({ ...prev, recreate: false }));
    }
  };

  const handleCreateCustomChannels = async () => {
    if (!teamCount || teamCount <= 0) {
      alert('กรุณาระบุจำนวนทีมที่ต้องการสร้าง');
      return;
    }

    setOperationLoading(prev => ({ ...prev, create: true }));
    setOperationProgress({ message: `กำลังสร้างห้องทีม ${teamCount} ทีม...`, show: true });
    
    try {
      const response = await discordService.createTeamChannels(teamCount, competitionName, useOldSystem);
      if (response.success && response.data) {
        setOperationProgress({ message: `สร้างห้องทีมเสร็จสิ้น: สร้างใหม่ ${response.data.createdChannels}/${response.data.totalTeams} ทีม, ข้าม ${response.data.skippedChannels} ทีม`, show: true });
        setShowCreateModal(false);
        await fetchTeamChannelsStatus(); // Refresh status
        setTimeout(() => setOperationProgress({ message: '', show: false }), 3000);
      } else {
        setOperationProgress({ message: `เกิดข้อผิดพลาด: ${response.error}`, show: true });
        setTimeout(() => setOperationProgress({ message: '', show: false }), 5000);
      }
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        setOperationProgress({ 
          message: `คำขอมากเกินไป กรุณารอ ${error.retryAfter || 300} วินาทีก่อนลองใหม่`, 
          show: true 
        });
      } else {
        setOperationProgress({ message: 'เกิดข้อผิดพลาดในการสร้างห้องทีม', show: true });
      }
      setTimeout(() => setOperationProgress({ message: '', show: false }), 5000);
      console.error('Create channels error:', err);
    } finally {
      setOperationLoading(prev => ({ ...prev, create: false }));
    }
  };

  const getStatusColor = (isReady: boolean) => {
    return isReady ? 'text-green-600' : 'text-red-600';
  };

  const getStatusBgColor = (isReady: boolean) => {
    return isReady ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Bot className="h-6 w-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-900">Discord Bot</h2>
        </div>
        <button
          onClick={fetchBotStatus}
          disabled={loading}
          className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Progress Indicator */}
      {operationProgress.show && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800">
                {operationProgress.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('status')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'status'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4" />
              <span>สถานะบอท</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'stats'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>สถิติการใช้งาน</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('message')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'message'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Send className="h-4 w-4" />
              <span>ส่งข้อความ</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('channels')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'channels'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>จัดการห้องทีม</span>
            </div>
          </button>
        </nav>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {activeTab === 'status' && botStatus && (
        <div className="space-y-6">
          {/* Bot Status Card */}
          <div className={`p-4 rounded-lg border ${getStatusBgColor(botStatus.isReady)}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {botStatus.isReady ? (
                  <CheckCircle className="h-6 w-6 text-green-600" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-600" />
                )}
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    Bot Status: <span className={getStatusColor(botStatus.isReady)}>
                      {botStatus.isReady ? 'Online' : 'Offline'}
                    </span>
                  </h3>
                  {botStatus.botUser && (
                    <p className="text-sm text-gray-600">
                      {botStatus.botUser.username}#{botStatus.botUser.discriminator}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Uptime</p>
                <p className="text-lg font-medium text-gray-900">
                  {formatUptime(botStatus.uptime)}
                </p>
              </div>
            </div>
          </div>

          {/* Bot Information */}
          {botStatus.botUser && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Bot Information</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Bot ID:</span>
                    <span className="text-sm font-mono text-gray-900">{botStatus.botUser.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Username:</span>
                    <span className="text-sm text-gray-900">{botStatus.botUser.username}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Discriminator:</span>
                    <span className="text-sm text-gray-900">#{botStatus.botUser.discriminator}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Statistics</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Servers:</span>
                    <span className="text-sm text-gray-900">{botStatus.guilds}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Status:</span>
                    <span className={`text-sm font-medium ${getStatusColor(botStatus.isReady)}`}>
                      {botStatus.isReady ? 'Ready' : 'Not Ready'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Guilds List */}
          {guilds.length > 0 && (
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <Server className="h-5 w-5 mr-2" />
                Discord Servers ({guilds.length})
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {guilds.map((guild) => (
                  <div key={guild.id} className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-3">
                      {guild.icon ? (
                        <img
                          src={guild.icon}
                          alt={guild.name}
                          className="h-10 w-10 rounded-full"
                        />
                      ) : (
                        <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <Server className="h-5 w-5 text-gray-600" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-medium text-gray-900 truncate">
                          {guild.name}
                        </h5>
                        <div className="flex items-center space-x-2 text-xs text-gray-500">
                          <Users className="h-3 w-3" />
                          <span>{guild.memberCount} members</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Last Updated */}
          {lastUpdated && (
            <div className="text-center text-sm text-gray-500 flex items-center justify-center space-x-2">
              <Clock className="h-4 w-4" />
              <span>Last updated: {lastUpdated.toLocaleTimeString('th-TH')}</span>
            </div>
          )}
        </div>
      )}

      {activeTab === 'message' && (
        <DiscordMessageSender />
      )}

      {activeTab === 'channels' && (
        <div className="space-y-6">
          {/* Channels Management Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">จัดการห้องทีม Discord</h3>
              <p className="text-sm text-gray-600">ตรวจสอบสถานะและจัดการห้องทีมทั้งหมด</p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={fetchTeamChannelsStatus}
                disabled={channelsLoading}
                className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`h-4 w-4 ${channelsLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Channels Error */}
          {channelsError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
                <p className="text-sm text-red-700">{channelsError}</p>
              </div>
            </div>
          )}

          {/* Channels Summary */}
          {teamChannelsStatus && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-blue-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">ทีมทั้งหมด</p>
                    <p className="text-2xl font-bold text-blue-600">{teamChannelsStatus.summary.totalTeams}</p>
                  </div>
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-green-900">สมบูรณ์</p>
                    <p className="text-2xl font-bold text-green-600">{teamChannelsStatus.summary.completeTeams}</p>
                  </div>
                </div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="flex items-center">
                  <AlertCircle className="h-8 w-8 text-yellow-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-yellow-900">ไม่สมบูรณ์</p>
                    <p className="text-2xl font-bold text-yellow-600">{teamChannelsStatus.summary.incompleteTeams}</p>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex items-center">
                  <Server className="h-8 w-8 text-gray-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">มีห้องแล้ว</p>
                    <p className="text-2xl font-bold text-gray-600">{teamChannelsStatus.summary.teamsWithChannels}</p>
                  </div>
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="flex items-center">
                  <XCircle className="h-8 w-8 text-red-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-red-900">ไม่มีห้อง</p>
                    <p className="text-2xl font-bold text-red-600">{teamChannelsStatus.summary.teamsWithoutChannels}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-4">
            <button
              onClick={() => setShowCreateModal(true)}
              disabled={channelsLoading || operationLoading.create}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {operationLoading.create ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>สร้างห้องแบบกำหนดเอง</span>
            </button>
            <button
              onClick={handleRecreateAllChannels}
              disabled={channelsLoading || operationLoading.recreate}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {operationLoading.recreate ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>สร้างห้องใหม่ทั้งหมด</span>
            </button>
            <button
              onClick={handleResetAllChannels}
              disabled={channelsLoading || operationLoading.reset}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {operationLoading.reset ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span>รีเซ็ตทั้งหมด</span>
            </button>
          </div>

          {/* Teams List */}
          {teamChannelsStatus && teamChannelsStatus.teams.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h4 className="text-lg font-medium text-gray-900">รายการทีม</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ทีม</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">โรงเรียน</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">สมาชิก</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">สถานะห้อง</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">รายละเอียด</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {teamChannelsStatus.teams.map((team) => (
                      <tr key={team.teamId}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              ทีม {team.teamNumber} - {team.teamName}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{team.schoolName}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{team.memberCount} คน</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              team.isComplete 
                                ? 'bg-green-100 text-green-800' 
                                : team.hasChannels 
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-red-100 text-red-800'
                            }`}>
                              {team.isComplete ? 'สมบูรณ์' : team.hasChannels ? 'ไม่สมบูรณ์' : 'ไม่มีห้อง'}
                            </span>
                            {team.channelInfo?.systemType && (
                              <div className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                team.channelInfo.systemType === 'old' 
                                  ? 'bg-blue-100 text-blue-800'
                                  : team.channelInfo.systemType === 'new'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-gray-100 text-gray-800'
                              }`}>
                                {team.channelInfo.systemType === 'old' ? 'ระบบเก่า' : team.channelInfo.systemType === 'new' ? 'ระบบใหม่' : 'ไม่ทราบ'}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {team.channelInfo ? (
                            <div className="space-y-1">
                              <div className={`flex items-center ${team.channelInfo.categoryExists ? 'text-green-600' : 'text-red-600'}`}>
                                <div className={`w-2 h-2 rounded-full mr-2 ${team.channelInfo.categoryExists ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                {team.channelInfo.categoryName}
                              </div>
                              <div className={`flex items-center ${team.channelInfo.staffChannelExists ? 'text-green-600' : 'text-red-600'}`}>
                                <div className={`w-2 h-2 rounded-full mr-2 ${team.channelInfo.staffChannelExists ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                {team.channelInfo.staffChannelName}
                              </div>
                              <div className={`flex items-center ${team.channelInfo.chatChannelExists ? 'text-green-600' : 'text-red-600'}`}>
                                <div className={`w-2 h-2 rounded-full mr-2 ${team.channelInfo.chatChannelExists ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                {team.channelInfo.chatChannelName}
                              </div>
                              <div className={`flex items-center ${team.channelInfo.voiceChannelExists ? 'text-green-600' : 'text-red-600'}`}>
                                <div className={`w-2 h-2 rounded-full mr-2 ${team.channelInfo.voiceChannelExists ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                {team.channelInfo.voiceChannelName}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">ไม่มีข้อมูล</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Loading State */}
          {channelsLoading && (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-blue-600 mr-2" />
              <span className="text-gray-600">กำลังโหลดข้อมูล...</span>
            </div>
          )}

          {/* Create Custom Channels Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">สร้างห้องทีมแบบกำหนดเอง</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ชื่อการแข่งขัน
                    </label>
                    <input
                      type="text"
                      value={competitionName}
                      onChange={(e) => setCompetitionName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="การแข่งขันที่"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      จำนวนทีมต่อหมวดหมู่
                    </label>
                    <input
                      type="number"
                      value={teamCount}
                      onChange={(e) => setTeamCount(parseInt(e.target.value) || 0)}
                      min="1"
                      max="500"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="50"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {useOldSystem 
                        ? 'โครงสร้าง: ทีม 1 - ชื่อทีม (หมวดหมู่) → ห้องแชท + ห้องพูด'
                        : `โครงสร้าง: ${competitionName} 1, ${competitionName} 2, ... (หมวดหมู่) → 1 - ชื่อทีม, 2 - ชื่อทีม, ... (ห้องพูด)`
                      }
                    </p>
                  </div>
                  
                  <div>
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={useOldSystem}
                        onChange={(e) => setUseOldSystem(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">ใช้ระบบเก่า (ทีมละหมวดหมู่)</span>
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      ระบบเก่า: แต่ละทีมมีหมวดหมู่แยกกัน (ห้องแชท + ห้องพูด)
                    </p>
                  </div>
                </div>

                <div className="flex space-x-3 mt-6">
                  <button
                    onClick={handleCreateCustomChannels}
                    disabled={channelsLoading || operationLoading.create || !teamCount || teamCount <= 0}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {operationLoading.create ? (
                      <div className="flex items-center justify-center space-x-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>กำลังสร้าง...</span>
                      </div>
                    ) : (
                      'สร้างห้อง'
                    )}
                  </button>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    disabled={channelsLoading}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Statistics Tab */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          {statsLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-blue-600 mr-2" />
              <span className="text-gray-600">Loading statistics...</span>
            </div>
          ) : botStats ? (
            <>
              {/* Daily Statistics */}
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-blue-600" />
                  สถิติการใช้งานรายวัน
                </h3>
                {/* Daily Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <BarChart3 className="h-6 w-6 text-blue-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">คำสั่งทั้งหมดวันนี้</p>
                        <p className="text-2xl font-bold text-blue-600">{botStats.daily.totalCommands}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">สถานะ</p>
                        <p className="text-lg font-bold text-green-600">
                          {botStats.daily.isToday ? 'วันนี้' : botStats.daily.date}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Server className="h-6 w-6 text-purple-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">เซิร์ฟเวอร์ที่เชื่อมต่อ</p>
                        <p className="text-2xl font-bold text-purple-600">{botStats.bot.connectedGuilds}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Daily Activity Chart */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">กราฟกิจกรรมรายวัน</h4>
                  <div className="space-y-3">
                    {/* Commands per Day */}
                    <div className="flex items-center space-x-3">
                      <div className="w-16 text-xs font-medium text-gray-600">คำสั่ง</div>
                      <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
                        <div 
                          className="bg-gradient-to-r from-blue-400 to-blue-600 h-4 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((botStats.daily.totalCommands / 100) * 100, 100)}%` }}
                        ></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-xs font-semibold text-white">
                            {botStats.daily.totalCommands}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Connected Servers */}
                    <div className="flex items-center space-x-3">
                      <div className="w-16 text-xs font-medium text-gray-600">เซิร์ฟเวอร์</div>
                      <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
                        <div 
                          className="bg-gradient-to-r from-purple-400 to-purple-600 h-4 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((botStats.bot.connectedGuilds / 5) * 100, 100)}%` }}
                        ></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-xs font-semibold text-white">
                            {botStats.bot.connectedGuilds}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rate Limiting Status */}
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Shield className="h-5 w-5 mr-2 text-orange-600" />
                  สถานะการป้องกัน Spam
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-orange-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Clock className="h-6 w-6 text-orange-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">ผู้ใช้ที่อยู่ใน Cooldown</p>
                        <p className="text-2xl font-bold text-orange-600">{botStats.rateLimits.activeCooldowns}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <div className="p-2 bg-red-100 rounded-lg">
                        <AlertCircle className="h-6 w-6 text-red-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">ผู้ใช้ที่ถูกจำกัด Rate Limit</p>
                        <p className="text-2xl font-bold text-red-600">{botStats.rateLimits.activeRateLimits}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Command Usage Statistics */}
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-green-600" />
                  สถิติการใช้งานคำสั่ง
                </h3>
                {Object.entries(botStats.commands).length > 0 ? (
                  <div className="space-y-4">
                    {/* Command Usage Chart */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">กราฟการใช้งานคำสั่ง</h4>
                      <div className="space-y-3">
                        {Object.entries(botStats.commands).map(([command, stats]) => {
                          const maxCount = Math.max(...Object.values(botStats.commands).map(s => s.count));
                          const percentage = maxCount > 0 ? (stats.count / maxCount) * 100 : 0;
                          
                          return (
                            <div key={command} className="flex items-center space-x-3">
                              <div className="w-24 text-xs font-medium text-gray-600 truncate">
                                {command.replace('_', ' ')}
                              </div>
                              <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                                <div 
                                  className="bg-gradient-to-r from-blue-500 to-green-500 h-6 rounded-full transition-all duration-500 flex items-center justify-center"
                                  style={{ width: `${percentage}%` }}
                                >
                                  <span className="text-xs font-semibold text-white">
                                    {stats.count}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Command Details */}
                    <div className="space-y-3">
                      {Object.entries(botStats.commands).map(([command, stats]) => (
                        <div key={command} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center">
                            <div className="p-2 bg-blue-100 rounded-lg mr-3">
                              <Bot className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{command}</p>
                              <p className="text-sm text-gray-500">
                                ใช้ล่าสุด: {new Date(stats.lastUsed).toLocaleString('th-TH')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-blue-600">{stats.count}</p>
                            <p className="text-sm text-gray-500">ครั้ง</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Bot className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>ยังไม่มีข้อมูลการใช้งานคำสั่ง</p>
                  </div>
                )}
              </div>

              {/* Refresh Button */}
              <div className="flex justify-end">
                <button
                  onClick={fetchBotStats}
                  disabled={statsLoading}
                  className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh Statistics</span>
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>ไม่สามารถโหลดสถิติได้</p>
            </div>
          )}
        </div>
      )}

      {loading && !botStatus && activeTab === 'status' && (
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-600 mr-2" />
          <span className="text-gray-600">Loading bot status...</span>
        </div>
      )}
    </div>
  );
};

export default DiscordBotStatus;
