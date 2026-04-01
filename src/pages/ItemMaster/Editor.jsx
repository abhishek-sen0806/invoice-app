import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  TextField,
  Grid,
  IconButton,
  Divider,
} from '@mui/material';
import { Close as CloseIcon, ImageOutlined as ImageIcon } from '@mui/icons-material';
import * as itemApi from '../../api/item';
import { apiErrorMessage } from '../../api/http';

const defaultForm = {
  name: '',
  description: '',
  rate: '',
  discount: '0.00',
};

const ItemMasterEditorPopup = ({ open, onClose, editItem, useLiveApi, onSaved }) => {
  const isEditing = Boolean(editItem?.itemID);

  const [formData, setFormData] = useState(defaultForm);
  const [updatedOn, setUpdatedOn] = useState(null);
  const [itemID, setItemID] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [pictureUrl, setPictureUrl] = useState('');
  const [pictureFile, setPictureFile] = useState(null);
  const [pictureError, setPictureError] = useState('');

  useEffect(() => {
    if (!open) return;
    setApiError('');
    setPictureError('');
    setPictureFile(null);
    if (editItem) {
      setFormData({
        name: editItem.name || '',
        description: editItem.description || '',
        rate: editItem.rate != null ? String(editItem.rate) : '',
        discount: editItem.discount != null ? String(editItem.discount) : '0.00',
      });
      setUpdatedOn(editItem.updatedOn ?? null);
      setItemID(editItem.itemID);
      setPictureUrl(editItem.imgUrl || '');
    } else {
      setFormData(defaultForm);
      setUpdatedOn(null);
      setItemID(null);
      setPictureUrl('');
    }
    setErrors({});
  }, [open, editItem]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name' && value.length > 50) return;
    if (name === 'description' && value.length > 500) return;

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    if (apiError) setApiError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setPictureError('');
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPictureError('Invalid file type.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPictureError('Invalid file size.');
      e.target.value = '';
      return;
    }
    setPictureFile(file);
    setPictureUrl(URL.createObjectURL(file));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name?.toString().trim()) {
      newErrors.name = 'Please enter item name.';
    }
    const rateStr = formData.rate?.toString() || '';
    if (!rateStr.trim()) {
      newErrors.rate = 'Enter a valid rate.';
    } else {
      const rateVal = parseFloat(rateStr);
      if (Number.isNaN(rateVal) || rateVal < 0) {
        newErrors.rate = 'Enter a valid rate.';
      }
    }
    const discountVal = parseFloat(formData.discount);
    if (!Number.isNaN(discountVal) && (discountVal < 0 || discountVal > 100)) {
      newErrors.discount = '0–100 only.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      itemName: formData.name.trim(),
      description: formData.description?.trim() ?? '',
      salesRate: parseFloat(formData.rate),
      discountPct: Number.isNaN(parseFloat(formData.discount)) ? 0 : parseFloat(formData.discount),
    };

    setIsSubmitting(true);
    setApiError('');

    try {
      if (!useLiveApi) {
        await new Promise((r) => setTimeout(r, 400));
        const saved = {
          id: isEditing ? editItem.id : Date.now(),
          itemID: isEditing ? editItem.itemID : Date.now(),
          name: formData.name.trim(),
          description: formData.description?.trim() ?? '',
          rate: parseFloat(formData.rate),
          discount: Number.isNaN(parseFloat(formData.discount)) ? 0 : parseFloat(formData.discount),
          imgUrl: pictureUrl || '',
          updatedOn: null,
        };
        onSaved?.(saved);
        onClose();
        return;
      }

      let id = itemID;
      if (isEditing) {
        const res = await itemApi.itemUpdate({
          itemID,
          updatedOn,
          ...payload,
        });
        setUpdatedOn(res.updatedOn ?? updatedOn);
      } else {
        const res = await itemApi.itemInsert(payload);
        id = res.primaryKeyID ?? res.itemID;
      }

      if (pictureFile && id) {
        await itemApi.itemUpdatePicture(id, pictureFile);
      }

      onSaved?.();
      onClose();
    } catch (err) {
      const msg = apiErrorMessage(err, 'Failed to save item.');
      if (err.response?.status === 412) {
        setApiError('Item updated by another user, please reload.');
      } else if (err.response?.status === 409) {
        setApiError('Name already exists.');
      } else {
        setApiError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2, m: { xs: 2, sm: 'auto' } } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 2, pt: 3, px: 4 }}>
        <Typography variant="h6" fontWeight={600} color="#333">
          {isEditing ? 'Edit Item' : 'New Item'}
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: '#888' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <Divider />

      <form onSubmit={handleSubmit} noValidate>
        <DialogContent sx={{ p: 4 }}>
          <Box sx={{ mb: 4 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: '#555' }}>
              Item Picture
            </Typography>
            <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  bgcolor: '#f5f5f5',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  border: '1px dashed #d9d9d9',
                  borderRadius: 2,
                  overflow: 'hidden',
                }}
              >
                {pictureUrl ? (
                  <img src={pictureUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#9e9e9e' }}>
                    <ImageIcon sx={{ fontSize: 24, mb: 0.5 }} />
                    <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>
                      Preview
                    </Typography>
                  </Box>
                )}
              </Box>
              <Box>
                <Button variant="outlined" component="label" size="small" sx={{ textTransform: 'none', mb: 0.5 }}>
                  {pictureFile ? pictureFile.name : 'No file chosen'}
                  <input hidden accept="image/png,image/jpeg" type="file" onChange={handleFileChange} />
                </Button>
                <Typography variant="caption" color="text.secondary" display="block">
                  PNG or JPG, max 5MB
                </Typography>
                {pictureError && (
                  <Typography variant="caption" color="error">
                    {pictureError}
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: '#555' }}>
              Item Name*
            </Typography>
            <TextField
              name="name"
              value={formData.name || ''}
              onChange={handleChange}
              size="small"
              placeholder="Enter item name"
              fullWidth
              required
              error={Boolean(errors.name)}
              helperText={errors.name}
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: '#555' }}>
              Description
            </Typography>
            <TextField
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              size="small"
              placeholder="Enter item description"
              multiline
              rows={3}
              fullWidth
              error={Boolean(errors.description)}
              helperText={errors.description}
            />
            <Typography variant="caption" display="block" textAlign="right" sx={{ mt: 0.5, color: '#888' }}>
              {(formData.description || '').length}/500
            </Typography>
          </Box>

          <Grid container spacing={3} sx={{ mb: 1 }}>
            <Grid size={{ xs: 6 }}>
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: '#555' }}>
                Sale Rate*
              </Typography>
              <TextField
                name="rate"
                value={formData.rate || ''}
                onChange={(e) => {
                  if (/^\d*\.?\d*$/.test(e.target.value)) handleChange(e);
                }}
                size="small"
                placeholder="0.00"
                fullWidth
                required
                error={Boolean(errors.rate)}
                helperText={errors.rate}
                inputProps={{ style: { textAlign: 'right' } }}
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1, color: '#555' }}>
                Discount %
              </Typography>
              <TextField
                name="discount"
                value={formData.discount || ''}
                onChange={(e) => {
                  if (/^\d*\.?\d*$/.test(e.target.value)) handleChange(e);
                }}
                size="small"
                placeholder="0"
                fullWidth
                error={Boolean(errors.discount)}
                helperText={errors.discount}
                inputProps={{ style: { textAlign: 'right' } }}
                InputProps={{
                  endAdornment: (
                    <Typography variant="body2" sx={{ color: '#555', ml: 1 }}>
                      %
                    </Typography>
                  ),
                }}
              />
            </Grid>
          </Grid>

          {apiError && (
            <Typography color="error" variant="body2" sx={{ mt: 2 }}>
              {apiError}
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, px: 4, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button onClick={onClose} variant="text" sx={{ color: '#666', textTransform: 'none', fontWeight: 500 }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disableElevation
            disabled={isSubmitting}
            sx={{ px: 3, textTransform: 'none', borderRadius: 1.5 }}
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ItemMasterEditorPopup;
