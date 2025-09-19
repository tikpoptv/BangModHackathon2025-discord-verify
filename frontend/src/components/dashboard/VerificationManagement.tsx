import { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle, 
  XCircle, 
  Clock,
  User,
  School,
  Users,
  Calendar,
  Check,
  X
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import type { 
  VerificationQueueItem, 
  VerificationQueueFilters
} from '../../services/adminService';

const VerificationManagement = () => {
  const [verifications, setVerifications] = useState<VerificationQueueItem[]>([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 20,
    hasNextPage: false,
    hasPrevPage: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
    show: boolean;
  }>({
    type: 'success',
    message: '',
    show: false
  });

  // Filter states
  const [filters, setFilters] = useState<VerificationQueueFilters>({
    status: '',
    school: '',
    team: '',
    search: '',
    page: 1,
    limit: 20
  });

  // Status options
  const statusOptions = [
    { value: '', label: 'ทุกสถานะ' },
    { value: 'submitted', label: 'ส่งข้อมูลแล้ว' },
    { value: 'verified', label: 'อนุมัติแล้ว' },
    { value: 'rejected', label: 'ปฏิเสธ' }
  ];

  // Load verification queue data
  const loadVerificationQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await adminService.getVerificationQueue(filters);
      
      if (response.success && response.data) {
        setVerifications(response.data.verifications);
        setPagination(response.data.pagination);
      } else {
        setError(response.error || 'เกิดข้อผิดพลาดในการดึงข้อมูล');
      }
    } catch (err: unknown) {
      const error = err as { response?: { status: number }; retryAfter?: number };
      if (error.response?.status === 429) {
        setError(`คำขอมากเกินไป กรุณารอ ${error.retryAfter || 60} วินาทีก่อนลองใหม่`);
      } else {
        setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Load data on component mount and when filters change
  useEffect(() => {
    loadVerificationQueue();
  }, [loadVerificationQueue]);

  // Handle filter changes
  const handleFilterChange = (key: keyof VerificationQueueFilters, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1 // Reset to first page when filters change
    }));
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  // Show notification
  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message, show: true });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  // Handle approve action
  const handleApprove = async (userId: number) => {
    setActionLoading(userId);
    try {
      const response = await adminService.approveVerification(userId);
      
      if (response.success) {
        // Reload data after successful approval
        await loadVerificationQueue();
        // Show success notification
        showNotification('success', 'อนุมัติการยืนยันตัวตนเรียบร้อยแล้ว');
      } else {
        const errorMessage = response.error || 'เกิดข้อผิดพลาดในการอนุมัติ';
        setError(errorMessage);
        // Show error notification
        showNotification('error', errorMessage);
      }
    } catch (error: unknown) {
      console.error('Error approving user:', error);
      const err = error as { response?: { status: number }; retryAfter?: number };
      let errorMessage = 'เกิดข้อผิดพลาดในการเชื่อมต่อ';
      
      if (err.response?.status === 429) {
        errorMessage = `คำขอมากเกินไป กรุณารอ ${err.retryAfter || 60} วินาทีก่อนลองใหม่`;
      }
      
      setError(errorMessage);
      // Show error notification
      showNotification('error', errorMessage);
    } finally {
      setActionLoading(null);
    }
  };

  // Handle reject action
  const handleReject = async (userId: number) => {
    setActionLoading(userId);
    try {
      const response = await adminService.rejectVerification(userId);
      
      if (response.success) {
        // Reload data after successful rejection
        await loadVerificationQueue();
        // Show success notification
        showNotification('success', 'ปฏิเสธการยืนยันตัวตนเรียบร้อยแล้ว');
      } else {
        const errorMessage = response.error || 'เกิดข้อผิดพลาดในการปฏิเสธ';
        setError(errorMessage);
        // Show error notification
        showNotification('error', errorMessage);
      }
    } catch (error: unknown) {
      console.error('Error rejecting user:', error);
      const err = error as { response?: { status: number }; retryAfter?: number };
      let errorMessage = 'เกิดข้อผิดพลาดในการเชื่อมต่อ';
      
      if (err.response?.status === 429) {
        errorMessage = `คำขอมากเกินไป กรุณารอ ${err.retryAfter || 60} วินาทีก่อนลองใหม่`;
      }
      
      setError(errorMessage);
      // Show error notification
      showNotification('error', errorMessage);
    } finally {
      setActionLoading(null);
    }
  };

  // Format date to Thailand timezone
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Bangkok'
    });
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      submitted: { color: 'bg-blue-100 text-blue-800', icon: Clock, label: 'ส่งข้อมูลแล้ว' },
      verified: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'อนุมัติแล้ว' },
      rejected: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'ปฏิเสธ' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.submitted;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Verification Queue</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <span>ทั้งหมด {pagination.totalItems} รายการ</span>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="ค้นหาชื่อ, username..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Status Filter */}
        <select
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {statusOptions.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {/* School Filter */}
        <input
          type="text"
          placeholder="กรองตามโรงเรียน..."
          value={filters.school || ''}
          onChange={(e) => handleFilterChange('school', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        {/* Team Filter */}
        <input
          type="text"
          placeholder="กรองตามทีม..."
          value={filters.team || ''}
          onChange={(e) => handleFilterChange('team', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-500">กำลังโหลดข้อมูล...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-800">{error}</p>
          <button 
            onClick={loadVerificationQueue}
            className="mt-2 text-red-600 hover:text-red-800 text-sm font-medium"
          >
            ลองใหม่
          </button>
        </div>
      )}

      {/* Verification Table */}
      {!loading && !error && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-900 w-48">ผู้ใช้</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 w-40">ข้อมูลนักเรียน</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 w-64">โรงเรียน/ทีม</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 w-32">สถานะ</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 w-40">วันที่</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 w-48">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody>
                {verifications.map((item) => (
                  <tr key={item.verification_id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-blue-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 truncate">
                            {item.discord_display_name || item.discord_username}
                          </p>
                          <p className="text-sm text-gray-500 truncate">@{item.discord_username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {item.first_name} {item.last_name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">ID: {item.student_id}</p>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <School className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-sm text-gray-900 truncate">{item.school_name}</span>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <Users className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-sm text-gray-500 truncate">{item.team_name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-2">
                        {getStatusBadge(item.status)}
                        {item.approved_by_username && (
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">
                              โดย {item.approved_by_username}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-sm text-gray-500 truncate">
                            ส่ง: {formatDate(item.created_at)}
                          </span>
                        </div>
                        {item.verified_at && (
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                            <span className="text-sm text-green-600 truncate">
                              อนุมัติ: {formatDate(item.verified_at)}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      {item.status === 'submitted' ? (
                        <div className="flex items-center space-x-2 min-w-0">
                          <button
                            onClick={() => handleApprove(item.user_id)}
                            disabled={actionLoading === item.user_id}
                            className="flex items-center justify-center space-x-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors min-w-[80px] flex-shrink-0"
                            title="อนุมัติ"
                          >
                            {actionLoading === item.user_id ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                            <span>อนุมัติ</span>
                          </button>
                          <button
                            onClick={() => handleReject(item.user_id)}
                            disabled={actionLoading === item.user_id}
                            className="flex items-center justify-center space-x-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors min-w-[80px] flex-shrink-0"
                            title="ไม่อนุมัติ"
                          >
                            {actionLoading === item.user_id ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <X className="w-4 h-4" />
                            )}
                            <span>ไม่อนุมัติ</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
      </div>

          {/* Empty State */}
          {verifications.length === 0 && (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-gray-400" />
        </div>
              <p className="text-gray-500">ไม่พบข้อมูลการยืนยันตัวตน</p>
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between mt-6 space-y-4 sm:space-y-0">
              {/* Pagination Info */}
              <div className="text-sm text-gray-500">
                แสดง {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} - {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} จาก {pagination.totalItems} รายการ
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center space-x-2">
                {/* First Page */}
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={pagination.currentPage === 1}
                  className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="หน้าแรก"
                >
                  <span className="text-sm font-medium">«</span>
                </button>

                {/* Previous Page */}
                <button
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                  disabled={!pagination.hasPrevPage}
                  className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="หน้าก่อนหน้า"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                {/* Page Numbers */}
                <div className="flex items-center space-x-1">
                  {(() => {
                    const totalPages = pagination.totalPages;
                    const currentPage = pagination.currentPage;
                    const pages = [];
                    
                    // Calculate page range to show
                    let startPage = Math.max(1, currentPage - 2);
                    let endPage = Math.min(totalPages, currentPage + 2);
                    
                    // Adjust range if we're near the beginning or end
                    if (currentPage <= 3) {
                      endPage = Math.min(5, totalPages);
                    }
                    if (currentPage >= totalPages - 2) {
                      startPage = Math.max(1, totalPages - 4);
                    }
                    
                    // Add first page and ellipsis if needed
                    if (startPage > 1) {
                      pages.push(
                        <button
                          key={1}
                          onClick={() => handlePageChange(1)}
                          className="px-3 py-1 rounded-lg text-sm text-gray-700 hover:bg-gray-100"
                        >
                          1
                        </button>
                      );
                      if (startPage > 2) {
                        pages.push(
                          <span key="ellipsis1" className="px-2 text-gray-500">
                            ...
                          </span>
                        );
                      }
                    }
                    
                    // Add page numbers in range
                    for (let i = startPage; i <= endPage; i++) {
                      pages.push(
                        <button
                          key={i}
                          onClick={() => handlePageChange(i)}
                          className={`px-3 py-1 rounded-lg text-sm ${
                            i === currentPage
                              ? 'bg-blue-600 text-white'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {i}
                        </button>
                      );
                    }
                    
                    // Add last page and ellipsis if needed
                    if (endPage < totalPages) {
                      if (endPage < totalPages - 1) {
                        pages.push(
                          <span key="ellipsis2" className="px-2 text-gray-500">
                            ...
                          </span>
                        );
                      }
                      pages.push(
                        <button
                          key={totalPages}
                          onClick={() => handlePageChange(totalPages)}
                          className="px-3 py-1 rounded-lg text-sm text-gray-700 hover:bg-gray-100"
                        >
                          {totalPages}
                        </button>
                      );
                    }
                    
                    return pages;
                  })()}
                </div>

                {/* Next Page */}
                <button
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                  disabled={!pagination.hasNextPage}
                  className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="หน้าถัดไป"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Last Page */}
                <button
                  onClick={() => handlePageChange(pagination.totalPages)}
                  disabled={pagination.currentPage === pagination.totalPages}
                  className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="หน้าสุดท้าย"
                >
                  <span className="text-sm font-medium">»</span>
                </button>
              </div>

              {/* Items Per Page Selector */}
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">แสดง:</span>
                <select
                  value={filters.limit || 20}
                  onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
                  className="px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-sm text-gray-500">รายการ</span>
              </div>
      </div>
          )}
        </>
      )}

      {/* Toast Notification */}
      {notification.show && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className={`flex items-center space-x-3 px-4 py-3 rounded-lg shadow-lg ${
            notification.type === 'success' 
              ? 'bg-green-500 text-white' 
              : 'bg-red-500 text-white'
          }`}>
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            <span className="font-medium">{notification.message}</span>
            <button
              onClick={() => setNotification(prev => ({ ...prev, show: false }))}
              className="ml-2 text-white hover:text-gray-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerificationManagement;
