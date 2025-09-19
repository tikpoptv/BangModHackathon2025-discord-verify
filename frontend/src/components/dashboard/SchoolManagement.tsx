import { useState, useEffect } from 'react';
import { School, Users, Plus, Edit, Trash2, UserPlus, Download, Search, Filter, X } from 'lucide-react';
import ImportDataModal from './ImportDataModal';
import { schoolService, type School as SchoolType } from '../../services/schoolService';
import { teamService, type Team as TeamType } from '../../services/teamService';
import { studentService, type Student as StudentType } from '../../services/studentService';

// Use types from services
type School = SchoolType;
type Student = StudentType;
type Team = TeamType;


const SchoolManagement = () => {
  const [activeTab, setActiveTab] = useState('schools');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Data states
  const [schools, setSchools] = useState<School[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSchool, setSelectedSchool] = useState<number | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Load data on component mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Load all data in parallel
      const [schoolsResponse, studentsResponse, teamsResponse] = await Promise.all([
        schoolService.getAllSchools(),
        studentService.getAllStudents(),
        teamService.getAllTeams()
      ]);

      if (schoolsResponse.success && schoolsResponse.data) {
        setSchools(schoolsResponse.data);
      } else {
        setError('ไม่สามารถโหลดข้อมูลโรงเรียนได้');
      }

      if (studentsResponse.success && studentsResponse.data) {
        setStudents(studentsResponse.data);
      } else {
        setError('ไม่สามารถโหลดข้อมูลนักเรียนได้');
      }

      if (teamsResponse.success && teamsResponse.data) {
        // Sort teams by team_number (numeric) then by name
        const sortedTeams = teamsResponse.data.sort((a, b) => {
          const aNum = parseInt(a.team_number) || 999999;
          const bNum = parseInt(b.team_number) || 999999;
          
          if (aNum !== bNum) {
            return aNum - bNum;
          }
          return a.name.localeCompare(b.name);
        });
        setTeams(sortedTeams);
      } else {
        setError('ไม่สามารถโหลดข้อมูลทีมได้');
      }
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการโหลดข้อมูล');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter functions
  const filteredSchools = schools.filter(school => 
    school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTeams = teams.filter(team => {
    const matchesSearch = team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         team.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         team.school_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSchool = selectedSchool === null || team.school_id === selectedSchool;
    
    return matchesSearch && matchesSchool;
  });

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.school_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.team_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSchool = selectedSchool === null || student.school_id === selectedSchool;
    const matchesTeam = selectedTeam === null || student.team_id === selectedTeam;
    
    return matchesSearch && matchesSchool && matchesTeam;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedSchool(null);
    setSelectedTeam(null);
  };


  const renderSchools = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">จัดการโรงเรียน</h3>
        <button 
          onClick={loadData}
          disabled={loading}
          className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
        >
          {loading ? 'กำลังโหลด...' : 'รีเฟรช'}
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="ค้นหาโรงเรียน..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <Filter className="w-4 h-4" />
          <span>ตัวกรอง</span>
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">โรงเรียน:</label>
              <select
                value={selectedSchool || ''}
                onChange={(e) => setSelectedSchool(e.target.value ? parseInt(e.target.value) : null)}
                className="px-3 py-1 border border-gray-300 rounded text-sm"
              >
                <option value="">ทั้งหมด</option>
                {schools.map(school => (
                  <option key={school.id} value={school.id}>{school.name}</option>
                ))}
              </select>
            </div>
            <button
              onClick={clearFilters}
              className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
            >
              <X className="w-3 h-3" />
              <span>ล้างตัวกรอง</span>
            </button>
          </div>
        </div>
      )}

      {/* Schools Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  โรงเรียน
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ประเภท
                </th>
                <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  สร้างเมื่อ
                </th>
                <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  อัพเดทล่าสุด
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : filteredSchools.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    {searchTerm || selectedSchool ? 'ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา' : 'ไม่พบข้อมูลโรงเรียน'}
                  </td>
                </tr>
              ) : (
                filteredSchools.map((school) => (
                <tr key={school.id} className="hover:bg-gray-50">
                  <td className="px-3 sm:px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <School className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                      </div>
                      <div className="ml-2 sm:ml-4">
                        <div className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[150px] sm:max-w-none">{school.name}</div>
                        <div className="text-xs text-gray-500">ID: {school.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      school.type === 'university' ? 'bg-purple-100 text-purple-800' :
                      school.type === 'high_school' ? 'bg-blue-100 text-blue-800' :
                      school.type === 'vocational' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {school.type === 'university' ? 'มหาวิทยาลัย' :
                       school.type === 'high_school' ? 'มัธยมศึกษา' :
                       school.type === 'vocational' ? 'อาชีวศึกษา' : 'อื่นๆ'}
                    </span>
                  </td>
                  <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(school.created_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok' })}
                  </td>
                  <td className="hidden lg:table-cell px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(school.updated_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok' })}
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-1 sm:space-x-2">
                      <button 
                        className="text-gray-400 cursor-not-allowed" 
                        disabled
                        title="Edit feature coming soon"
                      >
                        <Edit className="w-3 h-3 sm:w-4 sm:h-4" />
                      </button>
                      <button 
                        className="text-gray-400 cursor-not-allowed" 
                        disabled
                        title="Delete feature coming soon"
                      >
                        <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderTeams = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">จัดการทีม</h3>
        <button 
          onClick={loadData}
          disabled={loading}
          className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
        >
          {loading ? 'กำลังโหลด...' : 'รีเฟรช'}
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="ค้นหาทีม..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <Filter className="w-4 h-4" />
          <span>ตัวกรอง</span>
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">โรงเรียน:</label>
              <select
                value={selectedSchool || ''}
                onChange={(e) => setSelectedSchool(e.target.value ? parseInt(e.target.value) : null)}
                className="px-3 py-1 border border-gray-300 rounded text-sm"
              >
                <option value="">ทั้งหมด</option>
                {schools.map(school => (
                  <option key={school.id} value={school.id}>{school.name}</option>
                ))}
              </select>
            </div>
            <button
              onClick={clearFilters}
              className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
            >
              <X className="w-3 h-3" />
              <span>ล้างตัวกรอง</span>
            </button>
          </div>
        </div>
      )}

      {/* Teams Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ทีม
                </th>
                <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  คำอธิบาย
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  สมาชิก
                </th>
                <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  สร้างเมื่อ
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : filteredTeams.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    {searchTerm || selectedSchool ? 'ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา' : 'ไม่พบข้อมูลทีม'}
                  </td>
                </tr>
              ) : (
                filteredTeams.map((team) => (
                <tr key={team.id} className="hover:bg-gray-50">
                  <td className="px-3 sm:px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
                      </div>
                      <div className="ml-2 sm:ml-4">
                        <div className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[120px] sm:max-w-none">
                          {team.name}
                          {team.team_number && (
                            <span className="ml-2 text-xs text-gray-500">#{team.team_number}</span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">ID: {team.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell px-6 py-4">
                    <div className="text-sm text-gray-900 truncate max-w-[200px]">
                      {team.description || 'ไม่มีคำอธิบาย'}
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {students.filter(s => s.team_id === team.id).length} คน
                    </span>
                  </td>
                  <td className="hidden lg:table-cell px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(team.created_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok' })}
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-1 sm:space-x-2">
                      <button 
                        className="text-gray-400 cursor-not-allowed" 
                        disabled
                        title="Edit feature coming soon"
                      >
                        <Edit className="w-3 h-3 sm:w-4 sm:h-4" />
                      </button>
                      <button 
                        className="text-gray-400 cursor-not-allowed" 
                        disabled
                        title="Delete feature coming soon"
                      >
                        <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderStudents = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">จัดการรายชื่อนักเรียน</h3>
        <button 
          onClick={loadData}
          disabled={loading}
          className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
        >
          {loading ? 'กำลังโหลด...' : 'รีเฟรช'}
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="ค้นหานักเรียน..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <Filter className="w-4 h-4" />
          <span>ตัวกรอง</span>
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">โรงเรียน:</label>
              <select
                value={selectedSchool || ''}
                onChange={(e) => setSelectedSchool(e.target.value ? parseInt(e.target.value) : null)}
                className="px-3 py-1 border border-gray-300 rounded text-sm"
              >
                <option value="">ทั้งหมด</option>
                {schools.map(school => (
                  <option key={school.id} value={school.id}>{school.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">ทีม:</label>
              <select
                value={selectedTeam || ''}
                onChange={(e) => setSelectedTeam(e.target.value ? parseInt(e.target.value) : null)}
                className="px-3 py-1 border border-gray-300 rounded text-sm"
              >
                <option value="">ทั้งหมด</option>
                {teams.map(team => (
                  <option key={team.id} value={team.id}>
                    {team.name}{team.team_number ? ` #${team.team_number}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={clearFilters}
              className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
            >
              <X className="w-3 h-3" />
              <span>ล้างตัวกรอง</span>
            </button>
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  นักเรียน
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  โรงเรียน
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ทีม
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Discord User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  สร้างเมื่อ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    {searchTerm || selectedSchool || selectedTeam ? 'ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา' : 'ไม่พบข้อมูลนักเรียน'}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-green-600" />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {student.first_name} {student.last_name}
                        </div>
                        <div className="text-sm text-gray-500">ID: {student.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.school_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {student.team_name ? (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {student.team_name}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">ไม่มีทีม</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {student.user_id ? (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                        เชื่อมแล้ว
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">ยังไม่เชื่อม</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(student.created_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok' })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        className="text-gray-400 cursor-not-allowed" 
                        disabled
                        title="Edit feature coming soon"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        className="text-gray-400 cursor-not-allowed" 
                        disabled
                        title="Delete feature coming soon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Main Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">School & Team Management</h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">จัดการข้อมูลโรงเรียน ทีม และนักเรียน</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button 
              onClick={() => setIsImportModalOpen(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg text-xs sm:text-sm font-medium transition-colors flex items-center space-x-1 sm:space-x-2"
            >
              <Download className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Import ข้อมูลทั้งหมด</span>
              <span className="sm:hidden">Import</span>
            </button>
            <button 
              disabled
              className="bg-gray-400 text-white px-3 sm:px-6 py-2 sm:py-3 rounded-lg text-xs sm:text-sm font-medium cursor-not-allowed flex items-center space-x-1 sm:space-x-2"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">เพิ่มโรงเรียน</span>
              <span className="sm:hidden">โรงเรียน</span>
            </button>
            <button 
              disabled
              className="bg-gray-400 text-white px-3 sm:px-6 py-2 sm:py-3 rounded-lg text-xs sm:text-sm font-medium cursor-not-allowed flex items-center space-x-1 sm:space-x-2"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">เพิ่มทีม</span>
              <span className="sm:hidden">ทีม</span>
            </button>
            <button 
              disabled
              className="bg-gray-400 text-white px-3 sm:px-6 py-2 sm:py-3 rounded-lg text-xs sm:text-sm font-medium cursor-not-allowed flex items-center space-x-1 sm:space-x-2"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">เพิ่มนักเรียน</span>
              <span className="sm:hidden">นักเรียน</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-4 sm:mb-6">
        <nav className="flex flex-wrap gap-2 sm:gap-4 lg:gap-8">
          <button
            onClick={() => setActiveTab('schools')}
            className={`py-2 px-2 sm:px-1 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
              activeTab === 'schools'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-1 sm:space-x-2">
              <School className="w-3 h-3 sm:w-4 sm:h-4" />
              <span>โรงเรียน</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('teams')}
            className={`py-2 px-2 sm:px-1 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
              activeTab === 'teams'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-1 sm:space-x-2">
              <UserPlus className="w-3 h-3 sm:w-4 sm:h-4" />
              <span>ทีม</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`py-2 px-2 sm:px-1 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
              activeTab === 'students'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-1 sm:space-x-2">
              <Users className="w-3 h-3 sm:w-4 sm:h-4" />
              <span>นักเรียน</span>
            </div>
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'schools' ? renderSchools() : 
       activeTab === 'teams' ? renderTeams() : 
       renderStudents()}

      {/* Results Summary */}
      {(searchTerm || selectedSchool || selectedTeam) && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-700">
            แสดงผล: {activeTab === 'schools' ? filteredSchools.length : 
                     activeTab === 'teams' ? filteredTeams.length : 
                     filteredStudents.length} รายการ
            {searchTerm && ` (ค้นหา: "${searchTerm}")`}
            {selectedSchool && ` (โรงเรียน: ${schools.find(s => s.id === selectedSchool)?.name})`}
            {selectedTeam && ` (ทีม: ${teams.find(t => t.id === selectedTeam)?.name})`}
          </p>
        </div>
      )}

      {/* Import Modal */}
      <ImportDataModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          // Reload data after import
          loadData();
        }}
      />
    </div>
  );
};

export default SchoolManagement;
