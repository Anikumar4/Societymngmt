export default function FinanceSection() {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Finance Section</h2>
      <p className="text-gray-600">Finance overview and financial management features coming soon.</p>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-red-50 rounded-lg p-4 border border-red-200">
          <p className="text-sm font-medium text-gray-600">Total Dues</p>
          <p className="text-2xl font-bold text-red-600">₹120,000</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <p className="text-sm font-medium text-gray-600">Occupancy Rate</p>
          <p className="text-2xl font-bold text-green-600">85%</p>
        </div>
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <p className="text-sm font-medium text-gray-600">Active Requests</p>
          <p className="text-2xl font-bold text-blue-600">12</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <p className="text-sm font-medium text-gray-600">Compliance</p>
          <p className="text-2xl font-bold text-purple-600">Filed</p>
        </div>
      </div>
    </div>
  );
}
