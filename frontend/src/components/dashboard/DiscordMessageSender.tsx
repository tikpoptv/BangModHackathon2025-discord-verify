import { useState, useEffect } from 'react';
import { 
  Send, 
  MessageSquare, 
  Hash, 
  AlertCircle,
  CheckCircle,
  Loader2,
  Server
} from 'lucide-react';
import { discordService } from '../../services/discordService';
import type { DiscordGuild, DiscordChannel, SendMessageRequest } from '../../services/discordService';

const DiscordMessageSender = () => {
  const [guilds, setGuilds] = useState<DiscordGuild[]>([]);
  const [channels, setChannels] = useState<DiscordChannel[]>([]);
  const [selectedGuild, setSelectedGuild] = useState<string>('');
  const [selectedChannel, setSelectedChannel] = useState<string>('');
  const [message, setMessage] = useState('');
  const [embedTitle, setEmbedTitle] = useState('');
  const [embedDescription, setEmbedDescription] = useState('');
  const [embedColor, setEmbedColor] = useState('#3498db');
  const [loading, setLoading] = useState(false);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load guilds on component mount
  useEffect(() => {
    loadGuilds();
  }, []);

  // Load channels when guild changes
  useEffect(() => {
    if (selectedGuild) {
      loadChannels(selectedGuild);
    } else {
      setChannels([]);
      setSelectedChannel('');
    }
  }, [selectedGuild]);

  const loadGuilds = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await discordService.getGuilds();
      if (response.success && response.data) {
        setGuilds(response.data);
      } else {
        setError(response.error || 'ไม่สามารถดึงข้อมูลเซิร์ฟเวอร์ได้');
      }
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์');
      console.error('Load guilds error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadChannels = async (guildId: string) => {
    setChannelsLoading(true);
    setError(null);

    try {
      const response = await discordService.getGuildChannels(guildId);
      if (response.success && response.data) {
        setChannels(response.data);
      } else {
        setError(response.error || 'ไม่สามารถดึงข้อมูลช่องข้อความได้');
      }
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์');
      console.error('Load channels error:', err);
    } finally {
      setChannelsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedChannel) {
      setError('กรุณาเลือกช่องข้อความ');
      return;
    }

    if (!message && !embedTitle && !embedDescription) {
      setError('กรุณาใส่ข้อความหรือ embed');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const messageData: SendMessageRequest = {
        channelId: selectedChannel,
        message: message || undefined,
        embed: (embedTitle || embedDescription) ? {
          title: embedTitle || undefined,
          description: embedDescription || undefined,
          color: parseInt(embedColor.replace('#', ''), 16),
          timestamp: new Date().toISOString()
        } : undefined
      };

      const response = await discordService.sendMessage(messageData);
      if (response.success) {
        setSuccess('ส่งข้อความสำเร็จ!');
        setMessage('');
        setEmbedTitle('');
        setEmbedDescription('');
      } else {
        setError(response.error || 'ไม่สามารถส่งข้อความได้');
      }
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการส่งข้อความ');
      console.error('Send message error:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedGuildData = guilds.find(g => g.id === selectedGuild);
  const selectedChannelData = channels.find(c => c.id === selectedChannel);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center space-x-3 mb-6">
        <Send className="h-6 w-6 text-blue-600" />
        <h2 className="text-xl font-semibold text-gray-900">ส่งข้อความ Discord</h2>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
            <p className="text-sm text-green-700">{success}</p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Server Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Server className="h-4 w-4 inline mr-1" />
            เลือกเซิร์ฟเวอร์
          </label>
          <select
            value={selectedGuild}
            onChange={(e) => setSelectedGuild(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={loading}
          >
            <option value="">เลือกเซิร์ฟเวอร์...</option>
            {guilds.map((guild) => (
              <option key={guild.id} value={guild.id}>
                {guild.name} ({guild.memberCount} members)
              </option>
            ))}
          </select>
        </div>

        {/* Channel Selection */}
        {selectedGuild && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Hash className="h-4 w-4 inline mr-1" />
              เลือกช่องข้อความ
            </label>
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={channelsLoading}
            >
              <option value="">เลือกช่องข้อความ...</option>
              {channels.map((channel) => (
                <option key={channel.id} value={channel.id}>
                  #{channel.name}
                </option>
              ))}
            </select>
            {channelsLoading && (
              <div className="flex items-center mt-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                กำลังโหลดช่องข้อความ...
              </div>
            )}
          </div>
        )}

        {/* Message Content */}
        {selectedChannel && (
          <div className="space-y-4">
            {/* Text Message */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MessageSquare className="h-4 w-4 inline mr-1" />
                ข้อความ
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="พิมพ์ข้อความที่ต้องการส่ง..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
              />
            </div>

            {/* Embed Section */}
            <div className="border-t pt-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Embed (ไม่บังคับ)</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    หัวข้อ Embed
                  </label>
                  <input
                    type="text"
                    value={embedTitle}
                    onChange={(e) => setEmbedTitle(e.target.value)}
                    placeholder="หัวข้อ..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    สี Embed
                  </label>
                  <input
                    type="color"
                    value={embedColor}
                    onChange={(e) => setEmbedColor(e.target.value)}
                    className="w-full h-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  คำอธิบาย Embed
                </label>
                <textarea
                  value={embedDescription}
                  onChange={(e) => setEmbedDescription(e.target.value)}
                  placeholder="คำอธิบาย..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
            </div>

            {/* Send Button */}
            <div className="flex justify-end">
              <button
                onClick={handleSendMessage}
                disabled={loading || !selectedChannel}
                className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>ส่งข้อความ</span>
              </button>
            </div>
          </div>
        )}

        {/* Preview */}
        {selectedGuildData && selectedChannelData && (
          <div className="border-t pt-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">ตัวอย่างการส่ง</h3>
            <div className="bg-gray-50 p-4 rounded-md">
              <p className="text-sm text-gray-600">
                <strong>เซิร์ฟเวอร์:</strong> {selectedGuildData.name}
              </p>
              <p className="text-sm text-gray-600">
                <strong>ช่องข้อความ:</strong> #{selectedChannelData.name}
              </p>
              {message && (
                <p className="text-sm text-gray-600">
                  <strong>ข้อความ:</strong> {message}
                </p>
              )}
              {(embedTitle || embedDescription) && (
                <div className="mt-2 p-3 border-l-4 rounded" style={{ borderColor: embedColor }}>
                  {embedTitle && <p className="font-semibold text-gray-900">{embedTitle}</p>}
                  {embedDescription && <p className="text-gray-700">{embedDescription}</p>}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscordMessageSender;
