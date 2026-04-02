import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  IconButton,
  InputAdornment,
  FormHelperText,
  Alert,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import InsertPhotoIcon from '@mui/icons-material/InsertPhoto';
import { useNavigate, Link } from 'react-router-dom';
import { signupRequest, parseAuthError, isApiConfigured } from '../api/auth';
import { persistSession } from '../utils/authStorage';

const Signup = () => {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    companyName: '',
    address: '',
    city: '',
    zip: '',
    industry: '',
    currencySymbol: '',
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'firstName' && value.length > 50) return;
    if (name === 'lastName' && value.length > 50) return;
    if (name === 'password' && value.length > 20) return;
    if (name === 'companyName' && value.length > 100) return;
    if (name === 'address' && value.length > 500) return;
    if (name === 'city' && value.length > 50) return;
    if (name === 'zip' && value.length > 6) return;
    if (name === 'zip' && !/^\d*$/.test(value)) return;
    if (name === 'industry' && value.length > 50) return;
    if (name === 'currencySymbol' && value.length > 5) return;

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) {
        setErrors((prev) => ({ ...prev, logo: 'Use a JPG or PNG image.' }));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({ ...prev, logo: 'File must be at most 5 MB.' }));
        return;
      }
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
      setErrors((prev) => ({ ...prev, logo: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) newErrors.firstName = 'Please enter your first name.';
    if (!formData.lastName.trim()) newErrors.lastName = 'Please enter your last name.';

    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Enter a valid email address.';
    }

    if (!formData.password || formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long.';
    } else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must include letters and numbers.';
    }

    if (!formData.companyName.trim()) newErrors.companyName = 'Please enter your company name.';

    if (formData.zip && !/^\d{6}$/.test(formData.zip)) {
      newErrors.zip = 'Zip must be exactly 6 digits.';
    }

    // Currency Symbol (Improved)
    const symbol = formData.currencySymbol.trim();

    // Allow:
    // - Symbols (₹, $, €)
    // - 3-letter currency codes (AED, USD, INR)
    // - Max 5 chars
    const currencyRegex = /^[A-Za-z₹$€£¥₩₽₿]{1,5}$/;

    if (!symbol) {
      newErrors.currencySymbol = 'Currency symbol is required.';
    }
    else if (symbol.length > 5) {
      newErrors.currencySymbol = 'Maximum 5 characters allowed.';
    }
    else if (!currencyRegex.test(symbol)) {
      newErrors.currencySymbol = 'Enter a valid currency symbol.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculatePasswordStrength = (password) => {
    if (!password) return { label: 'Weak', value: 0, color: '#e0e0e0' };
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/(?=.*[A-Za-z])(?=.*\d)/.test(password)) score += 1;
    if (password.length >= 10 && /(?=.*[^A-Za-z0-9])/.test(password)) score += 1;

    if (score === 0) return { label: 'Weak', value: 33, color: '#f44336' };
    if (score === 1) return { label: 'Weak', value: 33, color: '#f44336' };
    if (score === 2) return { label: 'Fair', value: 66, color: '#ff9800' };
    return { label: 'Strong', value: 100, color: '#4caf50' };
  };

  const strength = calculatePasswordStrength(formData.password);

  const handleSignup = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    if (!isApiConfigured()) {
      setSubmitError('Add VITE_API_BASE_URL to your .env file (see .env.example).');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await signupRequest(formData, logoFile);
      persistSession(data, true);
      navigate('/dashboard');
    } catch (error) {
      setSubmitError(parseAuthError(error, 'Could not sign up. Try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 920, mx: 'auto', textAlign: 'center' }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: 'text.primary' }}>
        Create Your Account
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Set up your company and start invoicing in minutes.
      </Typography>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 4 },
          border: '1px solid #e0e0e0',
          borderRadius: 1,
          textAlign: 'left',
        }}
      >
        {submitError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {submitError}
          </Alert>
        )}
        <form onSubmit={handleSignup} noValidate>
          <Grid container spacing={{ xs: 3, md: 4 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography
                variant="subtitle1"
                sx={{ mb: 2, pb: 1, borderBottom: '1px solid #eaeaea', fontWeight: 600 }}
              >
                User Information
              </Typography>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  First Name*
                </Typography>
                <TextField
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Enter first name"
                  fullWidth
                  error={Boolean(errors.firstName)}
                  helperText={errors.firstName}
                />
              </Box>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Last Name*
                </Typography>
                <TextField
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Enter last name"
                  fullWidth
                  error={Boolean(errors.lastName)}
                  helperText={errors.lastName}
                />
              </Box>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Email*
                </Typography>
                <TextField
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  type="email"
                  placeholder="Enter your email"
                  fullWidth
                  error={Boolean(errors.email)}
                  helperText={errors.email}
                />
              </Box>

              <Box sx={{ mb: 1 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Password*
                </Typography>
                <TextField
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter password"
                  type={showPassword ? 'text' : 'password'}
                  fullWidth
                  error={Boolean(errors.password)}
                  helperText={errors.password}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <Box sx={{ display: 'flex', gap: 1.5, mt: 1, alignItems: 'center' }}>
                  <Box sx={{ flexGrow: 1, height: 4, bgcolor: '#e8e8e8', borderRadius: 1 }}>
                    <Box
                      sx={{
                        width: `${strength.value}%`,
                        height: '100%',
                        bgcolor: strength.color,
                        borderRadius: 1,
                        transition: 'width 0.25s, background-color 0.25s',
                      }}
                    />
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                    Password strength: {strength.label}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography
                variant="subtitle1"
                sx={{ mb: 2, pb: 1, borderBottom: '1px solid #eaeaea', fontWeight: 600 }}
              >
                Company Information
              </Typography>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Company Name*
                </Typography>
                <TextField
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  placeholder="Enter company name"
                  fullWidth
                  error={Boolean(errors.companyName)}
                  helperText={errors.companyName}
                />
              </Box>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Company Logo
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      bgcolor: '#ececec',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 1,
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {logoPreview ? (
                      <img src={logoPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <InsertPhotoIcon sx={{ color: '#9e9e9e', fontSize: 26 }} />
                    )}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Button
                      variant="outlined"
                      component="label"
                      sx={{
                        py: 0.75,
                        px: 2,
                        borderColor: '#ccc',
                        color: 'text.primary',
                        textTransform: 'none',
                        fontWeight: 400,
                        maxWidth: '100%',
                      }}
                    >
                      <Typography variant="body2" noWrap component="span">
                        {logoFile ? logoFile.name : 'No file chosen'}
                      </Typography>
                      <input hidden accept="image/png,image/jpeg" type="file" onChange={handleLogoChange} />
                    </Button>
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
                      Max 2-5 MB
                    </Typography>
                  </Box>
                </Box>
                {errors.logo && <FormHelperText error>{errors.logo}</FormHelperText>}
              </Box>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Address
                </Typography>
                <TextField
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter company address"
                  multiline
                  rows={3}
                  fullWidth
                />
              </Box>

              <Grid container spacing={2} sx={{ mb: 2.5 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                    City
                  </Typography>
                  <TextField
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                    Zip Code
                  </Typography>
                  <TextField
                    name="zip"
                    value={formData.zip}
                    onChange={handleChange}
                    placeholder="6 digit zip code"
                    fullWidth
                    error={Boolean(errors.zip)}
                    helperText={errors.zip}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Industry
                </Typography>
                <TextField
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  placeholder="Industry type"
                  fullWidth
                />
              </Box>

              <Box sx={{ mb: 0 }}>
                <Typography variant="body2" sx={{ mb: 0.75, fontWeight: 500 }}>
                  Currency Symbol*
                </Typography>
                <TextField
                  name="currencySymbol"
                  value={formData.currencySymbol}
                  onChange={handleChange}
                  placeholder="$, ₹, €, AED"
                  fullWidth
                  error={Boolean(errors.currencySymbol)}
                  helperText={errors.currencySymbol}
                />
              </Box>
            </Grid>


          </Grid>

          <Box sx={{ mt: 4, pt: 2.5, borderTop: '1px solid #eaeaea', textAlign: 'center' }}>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                mt: { xs: 2, md: 0 },
                pt: { xs: 4, md: 0 },
                pb: { xs: 1, md: 0 },
                position: { xs: 'sticky', md: 'static' },
                bottom: { xs: 0, md: 'auto' },
                bgcolor: { xs: 'background.paper', md: 'transparent' },
                zIndex: 2,
              }}
            >
              <Button
                type="submit"
                variant="contained"
                disableElevation
                disabled={isSubmitting}
                sx={{
                  maxWidth: { sm: 'none' },
                  py: 1,
                  px: 3,
                  borderRadius: 0.5,

                  // Default color
                  backgroundColor: '#5a5959',
                  color: '#fff',

                  // Hover
                  '&:hover': {
                    backgroundColor: '#8e8e8e',
                  },

                  // Disabled state (exact like screenshot)
                  '&.Mui-disabled': {
                    backgroundColor: '#bdbdbd',
                    color: '#fff',
                  },
                }}
              >
                {isSubmitting ? 'Signing up…' : 'Sign Up'}
              </Button>
            </Box>
            <Typography sx={{ pt: 4 }} variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Link to="/login" style={{ textDecoration: 'none', color: '#4f5052', fontWeight: 600 }}>
                Login
              </Link>
            </Typography>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};

export default Signup;
