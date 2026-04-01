import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  FormControlLabel,
  Checkbox,
  InputAdornment,
  IconButton,
  Alert,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useNavigate, Link } from 'react-router-dom';
import { loginRequest, parseAuthError, isApiConfigured } from '../api/auth';
import { persistSession } from '../utils/authStorage';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const validateEmail = (email) => {
    if (!email.trim()) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  const validatePassword = (password) => {
    if (!password) return false;
    if (password.length < 8 || password.length > 20) return false;
    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(password)) return false;
    return true;
  };

  const isFormValid = validateEmail(formData.email) && validatePassword(formData.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'password' && value.length > 20) return;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (authError) setAuthError('');
  };

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    if (!isApiConfigured()) {
      setAuthError('Add VITE_API_BASE_URL to your .env file (see .env.example).');
      return;
    }

    setIsSubmitting(true);
    setAuthError('');

    try {
      const data = await loginRequest({
        email: formData.email.trim(),
        password: formData.password,
        rememberMe: formData.rememberMe,
      });
      persistSession(data, formData.rememberMe);
      navigate('/dashboard');
    } catch (error) {
      setAuthError(parseAuthError(error, 'Email or password is wrong.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const emailError =
    touched.email && !validateEmail(formData.email) ? 'Enter a valid email.' : '';

  let passwordError = '';
  if (touched.password) {
    if (!formData.password) {
      passwordError = 'Enter your password.';
    } else if (!validatePassword(formData.password)) {
      passwordError = 'Password must be 8-20 characters long and include letters and numbers.';
    }
  }

  return (
    <Box sx={{ maxWidth: 440, mx: 'auto', textAlign: 'center' }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: 'text.primary' }}>
        Welcome Back
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Log in to your account.
      </Typography>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 4 },
          border: '1px solid #e0e0e0',
          borderRadius: 1,
          textAlign: 'left',
        }}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Box sx={{ mb: 2.5 }}>
            <Typography variant="body2" sx={{ mb: 0.75, color: 'text.primary', fontWeight: 500 }}>
              Email Address*
            </Typography>
            <TextField
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Enter your email"
              type="email"
              required
              fullWidth
              error={Boolean(emailError)}
              helperText={emailError}
              inputProps={{ 'aria-label': 'Email Address' }}
            />
          </Box>

          <Box sx={{ mb: 1.5 }}>
            <Typography variant="body2" sx={{ mb: 0.75, color: 'text.primary', fontWeight: 500 }}>
              Password*
            </Typography>
            <TextField
              name="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Enter password"
              type={showPassword ? 'text' : 'password'}
              required
              fullWidth
              error={Boolean(passwordError)}
              helperText={passwordError}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      size="small"
                    >
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
                inputProps: { 'aria-label': 'Password' },
              }}
            />
          </Box>

          {authError && (
            <Alert severity="error" sx={{ mb: 2, py: 0.5 }}>
              {authError}
            </Alert>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  sx={{ py: 0.5 }}
                />
              }
              label={<Typography variant="body2">Remember me</Typography>}
            />
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disableElevation
              disabled={!isFormValid || isSubmitting}
              sx={{
                minWidth: 120,
                py: 1.25,
                px: 3,
                borderRadius: 0.5,
                bgcolor: '#4a4a4a',
                '&:hover': { bgcolor: '#3d3d3d' },
              }}
            >
              {isSubmitting ? 'Logging in…' : 'Login'}
            </Button>
          </Box>

          <Box sx={{ mt: 3, pt: 2.5, borderTop: '1px solid #eaeaea', textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              <Link to="/signup" style={{ textDecoration: 'none', color: '#4f5052', fontWeight: 600 }}>
                Create account
              </Link>
            </Typography>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};

export default Login;
