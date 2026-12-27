import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';

interface ComplianceItem {
  id: string;
  name: string;
  description: string;
  deadline: string | null;
  recurrence: string;
  status: 'completed' | 'pending' | 'overdue';
  lastCompleted: string | null;
  daysRemaining: number | null;
}

interface Props {
  item: ComplianceItem;
  societyName: string;
}

export default function ComplianceChecklistItem({ item, societyName }: Props) {
  const getStatusStyles = (status: string, daysRemaining: number | null) => {
    if (status === 'completed') {
      return {
        bg: 'bg-green-50',
        border: 'border-green-200',
        icon: 'text-green-600',
        badge: 'bg-green-100 text-green-800',
      };
    }
    if (status === 'overdue') {
      return {
        bg: 'bg-red-50',
        border: 'border-red-200',
        icon: 'text-red-600',
        badge: 'bg-red-100 text-red-800',
      };
    }
    // pending
    if (daysRemaining !== null && daysRemaining <= 30) {
      return {
        bg: 'bg-yellow-50',
        border: 'border-yellow-200',
        icon: 'text-yellow-600',
        badge: 'bg-yellow-100 text-yellow-800',
      };
    }
    return {
      bg: 'bg-gray-50',
      border: 'border-gray-200',
      icon: 'text-gray-400',
      badge: 'bg-gray-100 text-gray-800',
    };
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getStatusLabel = (status: string, daysRemaining: number | null) => {
    if (status === 'completed') return 'Completed';
    if (status === 'overdue') return 'Overdue';
    if (daysRemaining !== null && daysRemaining <= 0) return 'Overdue';
    if (daysRemaining !== null && daysRemaining <= 7) return 'Urgent';
    if (daysRemaining !== null && daysRemaining <= 30) return 'Due Soon';
    return 'Pending';
  };

  const styles = getStatusStyles(item.status, item.daysRemaining);
  const statusLabel = getStatusLabel(item.status, item.daysRemaining);

  return (
    <div className={`${styles.bg} border ${styles.border} rounded-lg p-4`}>
      <div className="flex items-start gap-4">
        {/* Checkbox Icon */}
        <div className="flex-shrink-0 pt-1">
          {item.status === 'completed' ? (
            <CheckCircle2 className={`w-6 h-6 ${styles.icon}`} />
          ) : (
            <Circle className={`w-6 h-6 ${styles.icon}`} />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">{item.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{item.description}</p>

              {/* Details */}
              <div className="flex gap-4 mt-3 text-sm">
                <div className="text-gray-600">
                  <span className="font-medium">Deadline:</span>{' '}
                  <span>{formatDate(item.deadline)}</span>
                </div>
                <div className="text-gray-600">
                  <span className="font-medium">Recurrence:</span>{' '}
                  <span className="capitalize">{item.recurrence}</span>
                </div>
                {item.lastCompleted && (
                  <div className="text-gray-600">
                    <span className="font-medium">Last Completed:</span>{' '}
                    <span>{formatDate(item.lastCompleted)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Status Badge */}
            <div className="flex-shrink-0">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${styles.badge}`}>
                {item.status === 'completed' ? (
                  statusLabel
                ) : item.daysRemaining !== null && item.daysRemaining <= 0 ? (
                  <>
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Overdue
                  </>
                ) : item.daysRemaining !== null ? (
                  `${item.daysRemaining} days left`
                ) : (
                  statusLabel
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
