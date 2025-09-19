import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { verificationService } from '../services/verificationService';
import type { VerificationCheckResponse, SchoolsAndTeamsResponse, SubmitVerificationData } from '../services/verificationService';
import toast from 'react-hot-toast';
import { CheckCircle, AlertCircle, Info, Clock, Home, ChevronDown, Search } from 'lucide-react';

const Register: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userData, setUserData] = useState<VerificationCheckResponse | null>(null);
  
  // Form states
  const [school, setSchool] = useState('');
  const [team, setTeam] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  
  // Schools and teams data
  const [schoolsData, setSchoolsData] = useState<SchoolsAndTeamsResponse | null>(null);
  const [schoolSearchTerm, setSchoolSearchTerm] = useState('');
  const [showSchoolDropdown, setShowSchoolDropdown] = useState(false);
  const [showTeamDropdown, setShowTeamDropdown] = useState(false);
  
  // Submit state
  const [submitting, setSubmitting] = useState(false);
  
  const accesstoken = searchParams.get('accesstoken');

  // Helper function to get status display info
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'pending':
        return { text: 'รอการส่งข้อมูล', className: 'bg-yellow-100 text-yellow-800' };
      case 'submitted':
        return { text: 'ส่งข้อมูลและรอการตรวจสอบ', className: 'bg-blue-100 text-blue-800' };
      case 'under_review':
        return { text: 'อยู่ระหว่างตรวจสอบ', className: 'bg-orange-100 text-orange-800' };
      case 'verified':
        return { text: 'อนุมัติแล้ว', className: 'bg-green-100 text-green-800' };
      case 'rejected':
        return { text: 'ไม่อนุมัติ', className: 'bg-red-100 text-red-800' };
      default:
        return { text: status, className: 'bg-gray-100 text-gray-800' };
    }
  };

  useEffect(() => {
    const checkToken = async () => {
      if (!accesstoken) {
        setError('ไม่พบ verification token - กรุณาใช้ลิงก์ที่ได้รับจาก Discord bot');
        setLoading(false);
        return;
      }

      try {
        const response = await verificationService.checkVerificationToken(accesstoken);
        
        if (response.success && response.data) {
          setUserData(response.data);
          if (response.data.status === 'pending') {
            toast.success('Token ถูกต้อง! กรุณากรอกข้อมูลเพื่อยืนยันตัวตน');
            // Fetch schools and teams data for pending status
            await fetchSchoolsAndTeams(accesstoken);
          } else if (response.data.status === 'submitted') {
            toast.success('ข้อมูลของคุณได้รับการส่งแล้ว กรุณารอการอนุมัติจากแอดมิน');
          } else if (response.data.status === 'rejected') {
            toast.error('ข้อมูลของคุณไม่ผ่านการอนุมัติ กรุณาทำการ /verify ใหม่');
          } else if (response.data.status === 'verified') {
            toast.success('ยินดีด้วย! คุณได้รับการอนุมัติแล้ว');
          }
        } else {
          setError('Token ไม่ถูกต้อง - กรุณาติดต่อแอดมิน');
          toast.error('Token ไม่ถูกต้อง');
        }
      } catch {
        setError('เกิดข้อผิดพลาดในการตรวจสอบ token - กรุณาติดต่อแอดมิน');
        toast.error('เกิดข้อผิดพลาดในการตรวจสอบ token');
      } finally {
        setLoading(false);
      }
    };

    checkToken();
  }, [accesstoken]);

  // Fetch schools and teams data
  const fetchSchoolsAndTeams = async (token: string) => {
    try {
      const response = await verificationService.getSchoolsAndTeams(token);
      if (response.success && response.data) {
        setSchoolsData(response.data);
      } else {
        console.error('Failed to fetch schools and teams:', response.error);
      }
    } catch (error) {
      console.error('Error fetching schools and teams:', error);
    }
  };

  // Get filtered schools based on search term
  const getFilteredSchools = () => {
    if (!schoolsData) return [];
    
    return Object.keys(schoolsData).filter(schoolName =>
      schoolName.toLowerCase().includes(schoolSearchTerm.toLowerCase())
    );
  };

  // Get teams for selected school
  const getTeamsForSchool = () => {
    if (!school || !schoolsData) return [];
    return schoolsData[school]?.teams || [];
  };

  // Handle school selection
  const handleSchoolSelect = (selectedSchool: string) => {
    setSchool(selectedSchool);
    setTeam(''); // Reset team when school changes
    setSchoolSearchTerm(selectedSchool);
    setShowSchoolDropdown(false);
  };

  // Handle team selection
  const handleTeamSelect = (selectedTeam: string) => {
    setTeam(selectedTeam);
    setShowTeamDropdown(false);
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!accesstoken) {
      toast.error('ไม่พบ verification token');
      return;
    }

    // Validate form
    if (!school.trim() || !team.trim() || !firstName.trim() || !lastName.trim()) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    setSubmitting(true);

    try {
      const submitData: SubmitVerificationData = {
        school: school.trim(),
        team: team.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim()
      };

      const response = await verificationService.submitVerificationData(accesstoken, submitData);

      if (response.success) {
        toast.success('ส่งข้อมูลยืนยันตัวตนสำเร็จ!');
        
        // Update user data to reflect new status
        setUserData(prev => prev ? {
          ...prev,
          status: 'submitted'
        } : null);
        
        // Clear form
        setSchool('');
        setTeam('');
        setFirstName('');
        setLastName('');
        setSchoolSearchTerm('');
      } else {
        // Show specific error message from API
        const errorMessage = response.message || response.error || 'เกิดข้อผิดพลาดในการส่งข้อมูล';
        toast.error(errorMessage);
      }
    } catch (error: unknown) {
      console.error('Submit verification error:', error);
      
      // This should not happen with our API client, but just in case
      const errorMessage = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการส่งข้อมูล';
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">กำลังตรวจสอบ verification token...</p>
        </div>
      </div>
    );
  }

  // ไม่ต้อง return error page แล้ว ให้แสดงฟอร์มได้เสมอ

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-16 w-16 text-green-500" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">ยืนยันตัวตน</h1>
            <p className="text-gray-600">กรุณากรอกข้อมูลเพื่อยืนยันตัวตนของคุณ</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                <div>
                  <h3 className="text-red-800 font-medium">คำเตือน</h3>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Discord User Info - แสดงเฉพาะเมื่อมี userData */}
          {userData && (
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <h2 className="text-lg font-semibold text-blue-900 mb-3">ข้อมูล Discord</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-blue-700">Username</label>
                  <p className="text-blue-900 font-mono">{userData.user.discord_username}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700">Display Name</label>
                  <p className="text-blue-900">{userData.user.discord_display_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700">Discord ID</label>
                  <p className="text-blue-900 font-mono">{userData.user.discord_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700">สถานะ</label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusInfo(userData.status).className}`}>
                    {getStatusInfo(userData.status).text}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* แสดงข้อความเมื่อไม่มี userData */}
          {!userData && !error && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex">
                <Info className="h-5 w-5 text-yellow-500 mr-3 mt-0.5" />
                <div>
                  <h3 className="text-yellow-800 font-medium">ข้อมูล</h3>
                  <p className="text-yellow-700 text-sm mt-1">
                    กรุณาใช้ลิงก์ที่ได้รับจาก Discord bot เพื่อยืนยันตัวตน
                  </p>
                  <button
                    onClick={() => navigate('/')}
                    className="mt-2 text-blue-600 hover:text-blue-800 text-sm underline flex items-center"
                  >
                    <Home className="h-4 w-4 mr-1" />
                    กลับหน้าหลัก
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Status: PENDING - แสดงฟอร์มกรอกข้อมูล */}
          {userData && userData.status === 'pending' && (
            <div className="space-y-6">
              <div className="bg-blue-50 rounded-lg p-4 mb-6">
                <h2 className="text-lg font-semibold text-blue-900 mb-3">ข้อมูล Discord</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-blue-700">Username</label>
                    <p className="text-blue-900 font-mono">{userData.user.discord_username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-blue-700">Display Name</label>
                    <p className="text-blue-900">{userData.user.discord_display_name}</p>
                  </div>
                </div>
              </div>

              <h2 className="text-xl font-semibold text-gray-900">กรอกข้อมูลเพื่อยืนยันตัวตน</h2>
              
              {/* Step 1: โรงเรียน */}
              <div className="space-y-4">
                <div className="flex items-center mb-2">
                  <div className="flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-medium mr-3">1</div>
                  <h3 className="text-lg font-medium text-gray-900">โรงเรียน</h3>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    โรงเรียน <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="relative">
                      <input
                        type="text"
                        value={schoolSearchTerm}
                        onChange={(e) => {
                          setSchoolSearchTerm(e.target.value);
                          setShowSchoolDropdown(true);
                        }}
                        onFocus={() => setShowSchoolDropdown(true)}
                        className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="ค้นหาโรงเรียน..."
                      />
                      <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    </div>
                    
                    {showSchoolDropdown && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                        {getFilteredSchools().length > 0 ? (
                          getFilteredSchools().map((schoolName) => (
                            <div
                              key={schoolName}
                              onClick={() => handleSchoolSelect(schoolName)}
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                            >
                              {schoolName}
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-2 text-gray-500">ไม่พบโรงเรียนที่ค้นหา</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2: ทีม */}
              <div className="space-y-4">
                <div className="flex items-center mb-2">
                  <div className={`flex items-center justify-center w-6 h-6 rounded-full text-sm font-medium mr-3 ${
                    school.trim() ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-500'
                  }`}>2</div>
                  <h3 className={`text-lg font-medium ${
                    school.trim() ? 'text-gray-900' : 'text-gray-500'
                  }`}>ทีม</h3>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ทีม <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div
                      onClick={() => school && setShowTeamDropdown(!showTeamDropdown)}
                      className={`w-full px-3 py-2 pr-10 border rounded-md cursor-pointer flex items-center justify-between ${
                        school.trim() 
                          ? 'border-gray-300 focus:ring-2 focus:ring-blue-500' 
                          : 'border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      <span className={team ? 'text-gray-900' : 'text-gray-500'}>
                        {team || (school ? "เลือกทีม" : "กรุณาเลือกโรงเรียนก่อน")}
                      </span>
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    </div>
                    
                    {showTeamDropdown && school && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                        {getTeamsForSchool().length > 0 ? (
                          getTeamsForSchool().map((teamData) => (
                            <div
                              key={teamData.team_id}
                              onClick={() => handleTeamSelect(teamData.team_name)}
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                            >
                              {teamData.team_name}
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-2 text-gray-500">ไม่มีทีมในโรงเรียนนี้</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 3: ชื่อและนามสกุล */}
              <div className="space-y-4">
                <div className="flex items-center mb-2">
                  <div className={`flex items-center justify-center w-6 h-6 rounded-full text-sm font-medium mr-3 ${
                    school.trim() && team.trim() ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-500'
                  }`}>3</div>
                  <h3 className={`text-lg font-medium ${
                    school.trim() && team.trim() ? 'text-gray-900' : 'text-gray-500'
                  }`}>ชื่อและนามสกุล</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      ชื่อ <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      disabled={!school.trim() || !team.trim()}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                        school.trim() && team.trim()
                          ? 'border-gray-300 focus:ring-blue-500' 
                          : 'border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed'
                      }`}
                      placeholder={school.trim() && team.trim() ? "กรอกชื่อจริง" : "กรุณากรอกข้อมูลก่อนหน้า"}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      นามสกุล <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      disabled={!school.trim() || !team.trim()}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                        school.trim() && team.trim()
                          ? 'border-gray-300 focus:ring-blue-500' 
                          : 'border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed'
                      }`}
                      placeholder={school.trim() && team.trim() ? "กรอกนามสกุล" : "กรุณากรอกข้อมูลก่อนหน้า"}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!school.trim() || !team.trim() || !firstName.trim() || !lastName.trim() || submitting}
                  className={`w-full py-3 px-4 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors font-medium ${
                    school.trim() && team.trim() && firstName.trim() && lastName.trim() && !submitting
                      ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {submitting ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      กำลังส่งข้อมูล...
                    </div>
                  ) : school.trim() && team.trim() && firstName.trim() && lastName.trim() ? (
                    'ส่งข้อมูลยืนยันตัวตน'
                  ) : (
                    'กรุณากรอกข้อมูลให้ครบถ้วน'
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Status: SUBMITTED - รอการยืนยันจากแอดมิน */}
          {userData && userData.status === 'submitted' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6 text-center">
              <div className="flex justify-center mb-4">
                <Clock className="h-16 w-16 text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-green-900 mb-2">รอการยืนยันจากแอดมิน</h2>
              <p className="text-green-700 mb-4">
                ข้อมูลของคุณได้รับการส่งแล้ว กรุณารอการอนุมัติจากแอดมิน
              </p>
              <div className="bg-white rounded-lg p-4 mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">ข้อมูลที่ส่ง</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Discord Username</label>
                    <p className="text-gray-900 font-mono">{userData.user.discord_username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Display Name</label>
                    <p className="text-gray-900">{userData.user.discord_display_name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Discord ID</label>
                    <p className="text-gray-900 font-mono">{userData.user.discord_id}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">สถานะ</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusInfo(userData.status).className}`}>
                      {getStatusInfo(userData.status).text}
                    </span>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Verification Token</label>
                    <p className="text-gray-900 font-mono bg-gray-100 p-2 rounded text-sm break-all">{userData.token}</p>
                  </div>
                </div>
              </div>
              <p className="text-sm text-green-600 mb-4">
                คุณจะได้รับการแจ้งเตือนผ่าน Discord เมื่อได้รับการอนุมัติ
              </p>
              <button
                onClick={() => navigate('/')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center mx-auto"
              >
                <Home className="h-4 w-4 mr-2" />
                กลับหน้าหลัก
              </button>
            </div>
          )}

          {/* Status: REJECTED - ไม่อนุมัติ */}
          {userData && userData.status === 'rejected' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6 text-center">
              <div className="flex justify-center mb-4">
                <AlertCircle className="h-16 w-16 text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-red-900 mb-2">ไม่ผ่านการอนุมัติ</h2>
              <p className="text-red-700 mb-4">
                ข้อมูลของคุณไม่ผ่านการอนุมัติ กรุณาทำการ /verify ใหม่ใน Discord เพื่อยืนยันตัวตนใหม่
              </p>
              <div className="bg-white rounded-lg p-4 mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">ข้อมูล Discord</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Discord Username</label>
                    <p className="text-gray-900 font-mono">{userData.user.discord_username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Display Name</label>
                    <p className="text-gray-900">{userData.user.discord_display_name}</p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Verification Token</label>
                    <p className="text-gray-900 font-mono bg-gray-100 p-2 rounded text-sm break-all">{userData.token}</p>
                  </div>
                </div>
              </div>
              <p className="text-sm text-red-600 mb-4">
                กรุณาไปที่ Discord และใช้คำสั่ง /verify เพื่อเริ่มกระบวนการยืนยันตัวตนใหม่
              </p>
              <button
                onClick={() => navigate('/')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center mx-auto"
              >
                <Home className="h-4 w-4 mr-2" />
                กลับหน้าหลัก
              </button>
            </div>
          )}

          {/* Status: VERIFIED - อนุมัติแล้ว */}
          {userData && userData.status === 'verified' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6 text-center">
              <div className="flex justify-center mb-4">
                <CheckCircle className="h-16 w-16 text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-green-900 mb-2">ยินดีด้วย! คุณได้รับการอนุมัติแล้ว</h2>
              <p className="text-green-700 mb-4">
                ข้อมูลของคุณได้รับการอนุมัติจากแอดมินแล้ว
              </p>
              <div className="bg-white rounded-lg p-4 mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">ข้อมูล Discord</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Discord Username</label>
                    <p className="text-gray-900 font-mono">{userData.user.discord_username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Display Name</label>
                    <p className="text-gray-900">{userData.user.discord_display_name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Discord ID</label>
                    <p className="text-gray-900 font-mono">{userData.user.discord_id}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">สถานะ</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusInfo(userData.status).className}`}>
                      {getStatusInfo(userData.status).text}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">วันที่ยืนยัน</label>
                    <p className="text-gray-900">
                      {userData.verified_at 
                        ? new Date(userData.verified_at).toLocaleDateString('th-TH', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'Asia/Bangkok'
                          })
                        : 'ไม่ระบุ'
                      }
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Verification Token</label>
                    <p className="text-gray-900 font-mono bg-gray-100 p-2 rounded text-sm break-all">{userData.token}</p>
                  </div>
                </div>
              </div>
              <p className="text-sm text-green-600 mb-4">
                คุณสามารถใช้งานระบบได้ตามปกติแล้ว
              </p>
              <button
                onClick={() => navigate('/')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center mx-auto"
              >
                <Home className="h-4 w-4 mr-2" />
                กลับหน้าหลัก
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Register;
