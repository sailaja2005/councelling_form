import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { apiService } from '@/services/api';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: 'admin' | 'counselor' | 'mentor' | 'student';
}

const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  role
}) => {
  const [step, setStep] = useState<'email' | 'reset' | 'change'>('email');
  const [email, setEmail] = useState('');
  const [originalPassword, setOriginalPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    setStep('email');
    setEmail('');
    setOriginalPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    onClose();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await apiService.forgotPassword(email.trim(), role) as any;
      
      if (result.success) {
        setOriginalPassword(result.original_password);
        setStep('reset');
        toast.success('Original password retrieved successfully!');
      } else {
        setError(result.error || 'Failed to retrieve password');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      setError('No account found with this email and role');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      setLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      // First, get the user credentials to find the user ID
      const loginResult = await apiService.authenticateUser(email.trim(), originalPassword, role) as any;
      
      if (loginResult.success && loginResult.user) {
        // Now change the password using the original password
        const changeResult = await apiService.changeUserPassword(
          loginResult.user.id,
          originalPassword,
          newPassword
        ) as any;

        if (changeResult.success) {
          toast.success('Password changed successfully! You can now login with your new password.');
          handleClose();
        } else {
          setError(changeResult.error || 'Failed to change password');
        }
      } else {
        setError('Failed to verify original password');
      }
    } catch (error) {
      console.error('Password change error:', error);
      setError('Failed to change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 'email':
        return (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`Enter your ${role} email address`}
                required
                disabled={loading}
              />
            </div>
            
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Retrieving...' : 'Retrieve Password'}
              </Button>
            </div>
          </form>
        );

      case 'reset':
        return (
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Your Original Password</h4>
              <p className="text-blue-800 font-mono text-lg bg-blue-100 p-2 rounded border">
                {originalPassword}
              </p>
              <p className="text-sm text-blue-600 mt-2">
                This is your original password from the Excel sheet. Please enter a new password below.
              </p>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter your new password"
                  required
                  minLength={6}
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your new password"
                  required
                  minLength={6}
                  disabled={loading}
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Changing Password...' : 'Change Password'}
                </Button>
              </div>
            </form>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {step === 'email' ? 'Forgot Password' : 'Reset Password'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {step === 'email' && (
            <p className="text-sm text-gray-600">
              Enter your email address to retrieve your original password from the Excel sheet.
            </p>
          )}
          
          {renderStep()}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ForgotPasswordModal;