import { useEffect, useState, useMemo, useCallback } from 'react';
import { appointmentService } from '../../services/appointmentService';
import { userService } from '../../services/userService';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Label } from '../../components/Label';
import { format, addDays } from 'date-fns';
import { Calendar, Clock, User, X, CheckCircle, AlertCircle } from 'lucide-react';

export const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    doctor: '',
    appointmentDate: '',
    appointmentTime: '',
    reason: '',
    symptoms: '',
  });
  
  // Validation errors state
  const [errors, setErrors] = useState({
    doctor: '',
    appointmentDate: '',
    appointmentTime: '',
    reason: '',
  });
  
  // Track which fields have been touched (for showing errors only after interaction)
  const [touched, setTouched] = useState({
    doctor: false,
    appointmentDate: false,
    appointmentTime: false,
    reason: false,
  });

  // Generate date suggestions (next 7 days, excluding weekends)
  const dateSuggestions = useMemo(() => {
    const suggestions = [];
    let date = new Date();
    while (suggestions.length < 5) {
      date = addDays(date, 1);
      const day = date.getDay();
      if (day !== 0 && day !== 6) { // Skip weekends
        suggestions.push({
          value: format(date, 'yyyy-MM-dd'),
          label: format(date, 'EEE, MMM d')
        });
      }
    }
    return suggestions;
  }, []);

  // Time slot suggestions (9 AM - 5 PM)
  const timeSlots = useMemo(() => [
    { value: '09:00', label: '9:00 AM' },
    { value: '09:30', label: '9:30 AM' },
    { value: '10:00', label: '10:00 AM' },
    { value: '10:30', label: '10:30 AM' },
    { value: '11:00', label: '11:00 AM' },
    { value: '11:30', label: '11:30 AM' },
    { value: '12:00', label: '12:00 PM' },
    { value: '14:00', label: '2:00 PM' },
    { value: '14:30', label: '2:30 PM' },
    { value: '15:00', label: '3:00 PM' },
    { value: '15:30', label: '3:30 PM' },
    { value: '16:00', label: '4:00 PM' },
    { value: '16:30', label: '4:30 PM' },
  ], []);

  // Real-time validation function
  const validateField = useCallback((name, value) => {
    switch (name) {
      case 'doctor':
        if (!value) return 'Please select a doctor';
        return '';
      
      case 'appointmentDate': {
        if (!value) return 'Please select a date';
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selectedDate < today) return 'Date must be in the future';
        // Check if it's a weekend
        const day = selectedDate.getDay();
        if (day === 0 || day === 6) return 'Please select a weekday (Monday-Friday)';
        return '';
      }
      
      case 'appointmentTime': {
        if (!value) return 'Please select a time';
        const [hours, minutes] = value.split(':').map(Number);
        const timeInMinutes = hours * 60 + minutes;
        const startTime = 9 * 60; // 9:00 AM
        const endTime = 17 * 60; // 5:00 PM
        if (timeInMinutes < startTime || timeInMinutes > endTime) {
          return 'Time must be during business hours (9 AM - 5 PM)';
        }
        return '';
      }
      
      case 'reason':
        if (value && value.length > 0 && value.length < 10) {
          return 'Reason must be at least 10 characters';
        }
        return '';
      
      default:
        return '';
    }
  }, []);

  // Validate all fields
  const validateForm = useCallback(() => {
    const newErrors = {
      doctor: validateField('doctor', formData.doctor),
      appointmentDate: validateField('appointmentDate', formData.appointmentDate),
      appointmentTime: validateField('appointmentTime', formData.appointmentTime),
      reason: validateField('reason', formData.reason),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(error => error !== '');
  }, [formData, validateField]);

  // Check if form is valid (for disabling submit button)
  const isFormValid = useMemo(() => {
    return (
      formData.doctor &&
      formData.appointmentDate &&
      formData.appointmentTime &&
      !validateField('doctor', formData.doctor) &&
      !validateField('appointmentDate', formData.appointmentDate) &&
      !validateField('appointmentTime', formData.appointmentTime) &&
      !validateField('reason', formData.reason)
    );
  }, [formData, validateField]);

  // Handle field change with real-time validation
  const handleFieldChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    // Validate on change if field has been touched
    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  // Handle field blur (mark as touched and validate)
  const handleFieldBlur = (name) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, formData[name]) }));
  };

  useEffect(() => {
    fetchAppointments();
    fetchDoctors();
  }, []);

  const fetchAppointments = async () => {
    try {
      const { appointments: data } = await appointmentService.getAll();
      setAppointments(data);
    } catch (error) {
      console.error('Failed to fetch appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      // Use the dedicated doctors endpoint (accessible by all authenticated users)
      const { users } = await userService.getDoctors();
      setDoctors(users || []);
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
      setDoctors([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Mark all fields as touched to show all errors
    setTouched({
      doctor: true,
      appointmentDate: true,
      appointmentTime: true,
      reason: true,
    });
    
    // Validate form before submission
    if (!validateForm()) {
      return;
    }
    
    setSubmitting(true);
    setSuccessMessage('');
    
    try {
      await appointmentService.create(formData);
      setSuccessMessage('Appointment booked successfully!');
      
      // Reset form
      setFormData({
        doctor: '',
        appointmentDate: '',
        appointmentTime: '',
        reason: '',
        symptoms: '',
      });
      setTouched({
        doctor: false,
        appointmentDate: false,
        appointmentTime: false,
        reason: false,
      });
      setErrors({
        doctor: '',
        appointmentDate: '',
        appointmentTime: '',
        reason: '',
      });
      
      fetchAppointments();
      
      // Hide success message and form after 3 seconds
      setTimeout(() => {
        setSuccessMessage('');
        setShowForm(false);
      }, 3000);
    } catch (error) {
      const errorMsg = error.response?.data?.message || 
                       error.response?.data?.errors?.[0]?.msg ||
                       'Failed to create appointment. Please try again.';
      alert(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      try {
        await appointmentService.update(id, { status: 'cancelled' });
        fetchAppointments();
      } catch (error) {
        alert(error.response?.data?.message || 'Failed to cancel appointment');
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'completed':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Appointments</h1>
          <p className="text-muted-foreground mt-2">Manage your medical appointments</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          Book Appointment
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Book New Appointment</CardTitle>
          </CardHeader>
          <CardContent>
            {successMessage && (
              <div className="mb-4 p-4 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-lg flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                {successMessage}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Doctor Selection */}
              <div className="space-y-2">
                <Label htmlFor="doctor" className={touched.doctor && errors.doctor ? 'text-red-500' : ''}>
                  Doctor *
                </Label>
                <select
                  id="doctor"
                  className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    touched.doctor && errors.doctor 
                      ? 'border-red-500 focus:ring-red-500' 
                      : formData.doctor 
                        ? 'border-green-500 focus:ring-green-500' 
                        : 'border-input focus:ring-ring'
                  }`}
                  value={formData.doctor}
                  onChange={(e) => handleFieldChange('doctor', e.target.value)}
                  onBlur={() => handleFieldBlur('doctor')}
                  aria-invalid={touched.doctor && errors.doctor ? 'true' : 'false'}
                  aria-describedby={errors.doctor ? 'doctor-error' : undefined}
                >
                  <option value="">Select a doctor</option>
                  {doctors.length > 0 ? (
                    doctors.map((doctor) => (
                      <option key={doctor._id} value={doctor._id}>
                        Dr. {doctor.name?.replace(/^Dr\.?\s*/i, '')} {doctor.specialization && `- ${doctor.specialization}`}
                      </option>
                    ))
                  ) : (
                    <option disabled>Loading doctors...</option>
                  )}
                </select>
                {touched.doctor && errors.doctor && (
                  <p id="doctor-error" className="text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {errors.doctor}
                  </p>
                )}
              </div>

              {/* Date Selection with Suggestions */}
              <div className="space-y-2">
                <Label htmlFor="appointmentDate" className={touched.appointmentDate && errors.appointmentDate ? 'text-red-500' : ''}>
                  Date *
                </Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {dateSuggestions.map((date) => (
                    <button
                      key={date.value}
                      type="button"
                      onClick={() => handleFieldChange('appointmentDate', date.value)}
                      className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                        formData.appointmentDate === date.value
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background border-input hover:bg-accent'
                      }`}
                    >
                      {date.label}
                    </button>
                  ))}
                </div>
                <Input
                  id="appointmentDate"
                  type="date"
                  value={formData.appointmentDate}
                  onChange={(e) => handleFieldChange('appointmentDate', e.target.value)}
                  onBlur={() => handleFieldBlur('appointmentDate')}
                  min={new Date().toISOString().split('T')[0]}
                  className={
                    touched.appointmentDate && errors.appointmentDate 
                      ? 'border-red-500 focus:ring-red-500' 
                      : formData.appointmentDate 
                        ? 'border-green-500' 
                        : ''
                  }
                  aria-invalid={touched.appointmentDate && errors.appointmentDate ? 'true' : 'false'}
                  aria-describedby={errors.appointmentDate ? 'date-error' : undefined}
                />
                {touched.appointmentDate && errors.appointmentDate && (
                  <p id="date-error" className="text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {errors.appointmentDate}
                  </p>
                )}
              </div>

              {/* Time Selection with Suggestions */}
              <div className="space-y-2">
                <Label htmlFor="appointmentTime" className={touched.appointmentTime && errors.appointmentTime ? 'text-red-500' : ''}>
                  Time * <span className="text-muted-foreground font-normal">(Business hours: 9 AM - 5 PM)</span>
                </Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {timeSlots.map((slot) => (
                    <button
                      key={slot.value}
                      type="button"
                      onClick={() => handleFieldChange('appointmentTime', slot.value)}
                      className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                        formData.appointmentTime === slot.value
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background border-input hover:bg-accent'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
                <Input
                  id="appointmentTime"
                  type="time"
                  value={formData.appointmentTime}
                  onChange={(e) => handleFieldChange('appointmentTime', e.target.value)}
                  onBlur={() => handleFieldBlur('appointmentTime')}
                  min="09:00"
                  max="17:00"
                  className={
                    touched.appointmentTime && errors.appointmentTime 
                      ? 'border-red-500 focus:ring-red-500' 
                      : formData.appointmentTime 
                        ? 'border-green-500' 
                        : ''
                  }
                  aria-invalid={touched.appointmentTime && errors.appointmentTime ? 'true' : 'false'}
                  aria-describedby={errors.appointmentTime ? 'time-error' : undefined}
                />
                {touched.appointmentTime && errors.appointmentTime && (
                  <p id="time-error" className="text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {errors.appointmentTime}
                  </p>
                )}
              </div>

              {/* Reason */}
              <div className="space-y-2">
                <Label htmlFor="reason" className={touched.reason && errors.reason ? 'text-red-500' : ''}>
                  Reason for Visit <span className="text-muted-foreground font-normal">(min 10 characters if provided)</span>
                </Label>
                <Input
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => handleFieldChange('reason', e.target.value)}
                  onBlur={() => handleFieldBlur('reason')}
                  placeholder="Brief reason for visit (e.g., Annual checkup)"
                  className={
                    touched.reason && errors.reason 
                      ? 'border-red-500 focus:ring-red-500' 
                      : formData.reason && formData.reason.length >= 10 
                        ? 'border-green-500' 
                        : ''
                  }
                  aria-invalid={touched.reason && errors.reason ? 'true' : 'false'}
                  aria-describedby={errors.reason ? 'reason-error' : undefined}
                />
                <div className="flex justify-between items-center">
                  {touched.reason && errors.reason ? (
                    <p id="reason-error" className="text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" />
                      {errors.reason}
                    </p>
                  ) : (
                    <span></span>
                  )}
                  <span className={`text-xs ${formData.reason.length > 0 && formData.reason.length < 10 ? 'text-red-500' : 'text-muted-foreground'}`}>
                    {formData.reason.length}/10 characters
                  </span>
                </div>
              </div>

              {/* Symptoms */}
              <div className="space-y-2">
                <Label htmlFor="symptoms">Symptoms (Optional)</Label>
                <textarea
                  id="symptoms"
                  className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  value={formData.symptoms}
                  onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                  placeholder="Describe your symptoms..."
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex flex-col space-y-3 pt-2">
                {/* Form validation summary */}
                {!isFormValid && Object.values(touched).some(t => t) && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                    <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Please fix the errors above before submitting
                    </p>
                  </div>
                )}
                
                <div className="flex space-x-2">
                  <Button 
                    type="submit" 
                    disabled={submitting || !isFormValid}
                    className={!isFormValid ? 'opacity-50 cursor-not-allowed' : ''}
                  >
                    {submitting ? (
                      <>
                        <span className="animate-spin mr-2">⏳</span>
                        Booking...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Book Appointment
                      </>
                    )}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {appointments.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">No appointments found</p>
            </CardContent>
          </Card>
        ) : (
          appointments.map((appointment) => (
            <Card key={appointment._id}>
              <CardContent className="pt-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <User className="h-5 w-5 text-muted-foreground" />
                      <span className="font-semibold">
                        Dr. {appointment.doctor?.name}
                      </span>
                      {appointment.doctor?.specialization && (
                        <span className="text-sm text-muted-foreground">
                          - {appointment.doctor.specialization}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{format(new Date(appointment.appointmentDate), 'MMM dd, yyyy')}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{appointment.appointmentTime}</span>
                      </div>
                    </div>
                    {appointment.reason && (
                      <p className="text-sm">{appointment.reason}</p>
                    )}
                    {appointment.symptoms && (
                      <p className="text-sm text-muted-foreground">
                        Symptoms: {appointment.symptoms}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end space-y-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                      {appointment.status}
                    </span>
                    {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancel(appointment._id)}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

