// --- File: app/dashboard/FormatRecord.tsx ---
'use client';

// A "Type Guard" to check if an object has a specific property
function hasProp<K extends string>(data: any, prop: K): data is Record<K, unknown> {
  return typeof data === 'object' && data !== null && prop in data;
}

// Define the type for the record prop
type RecordProps = {
  record: {
    record_type: string;
    content: any;
  };
};

// This is our new "smart" component
export default function FormatRecord({ record }: RecordProps) {
  const { record_type, content } = record;

  switch (record_type) {
    case 'lab_result':
      if (
        hasProp(content, 'test') &&
        hasProp(content, 'value') &&
        hasProp(content, 'unit') &&
        hasProp(content, 'range')
      ) {
        return (
          <div className="text-sm">
            <span className="font-semibold">{content.test}: </span>
            <span className="font-bold text-blue-500">{content.value}</span>
            <span className="text-gray-500"> {content.unit}</span>
            <span className="ml-2 text-gray-400">(Range: {content.range})</span>
          </div>
        );
      }
      break; // Fallback to default if shape is wrong

    case 'discharge_summary':
      if (hasProp(content, 'summary')) {
        return (
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {String(content.summary)}
          </p>
        );
      }
      break;

    case 'medication_list':
      if (
        hasProp(content, 'medication') &&
        hasProp(content, 'dosage') &&
        hasProp(content, 'frequency')
      ) {
        return (
          <div className="text-sm">
            <span className="font-semibold">{content.medication}: </span>
            <span>{content.dosage}</span>
            <span className="ml-2 text-gray-500">({content.frequency})</span>
          </div>
        );
      }
      break;
    
    // Fallback for unknown record types or bad data
    default:
      return (
        <pre className="mt-1 p-2 bg-gray-100 dark:bg-gray-800 rounded-md text-sm">
          {JSON.stringify(content, null, 2)}
        </pre>
      );
  }

  // Fallback for shapes that don't match
  return (
    <pre className="mt-1 p-2 bg-gray-100 dark:bg-gray-800 rounded-md text-sm">
      {JSON.stringify(content, null, 2)}
    </pre>
  );
}