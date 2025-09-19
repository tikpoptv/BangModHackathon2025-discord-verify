import { Users, CheckCircle, Clock, XCircle } from 'lucide-react';

const Overview = () => {
  const stats = [
    { title: 'Total Users', value: '1,234', color: 'blue' },
    { title: 'Verified Users', value: '1,180', color: 'green' },
    { title: 'Pending Review', value: '54', color: 'yellow' },
    { title: 'Rejected', value: '12', color: 'red' }
  ];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                stat.color === 'blue' ? 'bg-blue-100' :
                stat.color === 'green' ? 'bg-green-100' :
                stat.color === 'yellow' ? 'bg-yellow-100' : 'bg-red-100'
              }`}>
                {stat.color === 'blue' ? <Users className="w-6 h-6 text-blue-600" /> :
                 stat.color === 'green' ? <CheckCircle className="w-6 h-6 text-green-600" /> :
                 stat.color === 'yellow' ? <Clock className="w-6 h-6 text-yellow-600" /> : 
                 <XCircle className="w-6 h-6 text-red-600" />}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Discord Bot Status */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Discord Bot Status</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Bot Online</p>
                <p className="text-sm text-gray-500">Connected to Discord</p>
              </div>
            </div>
            <span className="text-sm text-green-600 font-medium">Active</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Server Members</p>
                <p className="text-sm text-gray-500">1,234 members</p>
              </div>
            </div>
            <span className="text-sm text-blue-600 font-medium">1,234</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Verification Queue</p>
                <p className="text-sm text-gray-500">Pending verifications</p>
              </div>
            </div>
            <span className="text-sm text-purple-600 font-medium">54</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Overview;
