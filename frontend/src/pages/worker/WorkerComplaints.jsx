/**
 * Worker Complaints Page
 */
import { useState, useEffect } from 'react';
import AppShell from '../../components/common/AppShell';
import WorkerDashboard from './WorkerDashboard';

// WorkerComplaints is an extended view of WorkerDashboard with filter
export default function WorkerComplaints() {
  return <WorkerDashboard />;
}
