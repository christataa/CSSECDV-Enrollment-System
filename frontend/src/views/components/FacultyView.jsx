'use client';
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Alert, AlertDescription } from '../../components/ui/alert';


export default function FacultyView({ enrollments, onUploadGrade }) {
  const [gradeForm, setGradeForm] = useState({ enrollmentId: '', grade: '' });
  const [error, setError] = useState('');
// Valid grade options
  const gradeOptions = [
    { value: '', label: 'Select Grade' },
    { value: '1.00', label: '1.00' },
    { value: '1.50', label: '1.50' },
    { value: '2.00', label: '2.00' },
    { value: '2.50', label: '2.50' },
    { value: '3.00', label: '3.00' },
    { value: '4.00', label: '4.00' },
    { value: '5.00', label: '0.00 (Failure)' },
    { value: 'INC', label: 'INC (Incomplete)' },
  ];


const handleSubmit = () => {
    // Clear previous error
    setError('');

    // Validate enrollment ID
    if (!gradeForm.enrollmentId || gradeForm.enrollmentId.trim() === '') {
      setError('Please enter an Enrollment ID');
      return;
    }

    // Validate grade
    if (!gradeForm.grade || gradeForm.grade === '') {
      setError('Please select a grade');
      return;
    }

    // Check if enrollment ID exists
    const enrollmentExists = enrollments.some(
      e => e.enrollment_id === parseInt(gradeForm.enrollmentId)
    );

    if (!enrollmentExists) {
      setError('Enrollment ID not found in your sections');
      return;
    }

    // Submit if validation passes
    onUploadGrade(parseInt(gradeForm.enrollmentId), gradeForm.grade);
    setGradeForm({ enrollmentId: '', grade: '' });
    setError('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle  className="p-4"> Upload Grades</CardTitle>
        <cardDescription className="px-4">
          Enter the Enrollment ID and Grade to upload student grades.
        </cardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 mb-6 px-4 rounded-lg">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <Input
              type="number"
              placeholder="Enrollment ID"
              value={gradeForm.enrollmentId}
              onChange={(e) => {
                setGradeForm({ ...gradeForm, enrollmentId: e.target.value });
                setError(''); // Clear error on input change
              }}            
            />
          <select
              value={gradeForm.grade}
              onChange={(e) => {
                setGradeForm({ ...gradeForm, grade: e.target.value });
                setError(''); // Clear error on selection change
              }}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {gradeOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <Button onClick={handleSubmit} className="w-full hover:shadow-md">Update Grade</Button>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-xxl p-4">All Student Enrollments</h3>
          <div className="space-y-2 px-4">
            {enrollments.map(enrollment => (
              <div key={enrollment.enrollment_id} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Enrollment ID: {enrollment.enrollment_id}</p>
                    <p className="font-semibold text-lg text-gray-600">
                      {enrollment.course_code}-{enrollment.section_name} - {enrollment.course_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Student: {enrollment.student_name || 'Unknown'}</p>
                    
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Current Grade:</p>
                    <p className="text-2xl font-bold">
                      {enrollment.grade ? parseFloat(enrollment.grade).toFixed(1) : (
                        <span className="text-gray-400">Not graded</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {enrollments.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No enrollments to grade
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}