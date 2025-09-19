import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

const Home = () => {
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleCheckStatus = async () => {
    if (!token.trim()) {
      alert('กรุณาใส่ Verification Token');
      return;
    }

    setIsLoading(true);
    try {
      // Navigate to register page with token
      navigate(`/register?accesstoken=${encodeURIComponent(token.trim())}`);
    } catch (error) {
      console.error('Error checking status:', error);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCheckStatus();
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="max-w-2xl mx-auto px-8 text-center">
        {/* Logo/Icon */}
        <div className="mb-12">
          <div className="w-16 h-16 bg-blue-600 rounded-xl mx-auto mb-6 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="white" viewBox="0 0 16 16">
              <path d="M13.545 2.907a13.2 13.2 0 0 0-3.257-1.011.05.05 0 0 0-.052.025c-.141.25-.297.577-.406.833a12.2 12.2 0 0 0-3.658 0 8 8 0 0 0-.412-.833.05.05 0 0 0-.052-.025c-1.125.194-2.22.534-3.257 1.011a.04.04 0 0 0-.021.018C.356 6.024-.213 9.047.066 12.032q.003.022.021.037a13.3 13.3 0 0 0 3.995 2.02.05.05 0 0 0 .056-.019q.463-.63.818-1.329a.05.05 0 0 0-.01-.059l-.018-.011a9 9 0 0 1-1.248-.595.05.05 0 0 1-.02-.066l.015-.019q.127-.095.248-.195a.05.05 0 0 1 .051-.007c2.619 1.196 5.454 1.196 8.041 0a.05.05 0 0 1 .053.007q.121.1.248.195a.05.05 0 0 1-.004.085 8 8 0 0 1-1.249.594.05.05 0 0 0-.03.03.05.05 0 0 0 .003.041c.24.465.515.909.817 1.329a.05.05 0 0 0 .056.019 13.2 13.2 0 0 0 4.001-2.02.05.05 0 0 0 .021-.037c.334-3.451-.559-6.449-2.366-9.106a.03.03 0 0 0-.02-.019m-8.198 7.307c-.789 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.45.73 1.438 1.613 0 .888-.637 1.612-1.438 1.612m5.316 0c-.788 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.451.73 1.438 1.613 0 .888-.631 1.612-1.438 1.612"/>
            </svg>
          </div>
        </div>

        {/* Main Title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-light text-gray-900 mb-6 leading-tight px-4">
          Bangmod Hackathon
          <span className="block text-blue-600 font-medium mt-2">Discord Verification</span>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-gray-600 mb-8 sm:mb-12 leading-relaxed max-w-lg mx-auto px-4">
          ระบบยืนยันตัวตนสำหรับเข้าร่วม Discord Server ของ Bangmod Hackathon
        </p>

        {/* Main Card */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-10 mb-12 shadow-lg">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-3">ระบบนี้คืออะไร?</h2>
            <p className="text-gray-600 leading-relaxed max-w-2xl mx-auto text-sm sm:text-base">
              ระบบ Discord Verification ที่ช่วยให้ผู้เข้าร่วมสามารถยืนยันตัวตนและเข้าร่วม Discord Server ได้อย่างปลอดภัย
            </p>
          </div>
          
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-4 sm:p-8 border border-blue-100">
            <div className="text-center mb-4 sm:mb-6">
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">ตรวจสอบสถานะการยืนยันตัวตน</h3>
              <p className="text-gray-600 text-sm sm:text-base">
                หากคุณมี Verification Token แล้ว กรุณาใส่เพื่อตรวจสอบสถานะ
              </p>
            </div>
            
            <div className="max-w-lg mx-auto">
              {/* Desktop/Tablet Layout */}
              <div className="hidden sm:block relative">
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="ใส่ Verification Token ของคุณ"
                  className="w-full px-5 py-4 pr-32 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all duration-200 bg-white shadow-sm"
                />
                <button
                  onClick={handleCheckStatus}
                  disabled={isLoading || !token.trim()}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm shadow-md hover:shadow-lg"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      กำลังตรวจสอบ...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      ตรวจสอบ
                    </>
                  )}
                </button>
              </div>

              {/* Mobile Layout */}
              <div className="block sm:hidden space-y-3">
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="ใส่ Verification Token ของคุณ"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all duration-200 bg-white shadow-sm"
                />
                <button
                  onClick={handleCheckStatus}
                  disabled={isLoading || !token.trim()}
                  className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 text-sm shadow-md hover:shadow-lg"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      กำลังตรวจสอบ...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      ตรวจสอบ
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>


        {/* Footer */}
        <div className="mt-16 text-sm text-gray-400">
          <p>© 2025 Bangmod Hackathon</p>
        </div>
      </div>
    </div>
  );
};

export default Home;
