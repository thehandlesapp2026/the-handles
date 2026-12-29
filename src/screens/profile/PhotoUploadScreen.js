import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import PhotoUploadStep from '../../components/onboarding/PhotoUploadStep';
import AppToast from '../../components/AppToast';
import { showAppAlert } from '../../components/AppAlertHost';
import { getMyProfile, updateMyProfile } from '../../services/profileService';
import { profilePhotoUri, setMyPhoto } from '../../services/myPhoto';

const photoSaveMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  'Could not save photos. Try again.';

const PhotoUploadScreen = ({ navigation }) => {
  const [photos, setPhotos] = useState([null, null, null, null]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ visible: false, title: '', message: '' });

  useEffect(() => {
    getMyProfile()
      .then((profile) => {
        const list = Array.isArray(profile?.photos) ? profile.photos : [];
        setPhotos([list[0] || null, list[1] || null, list[2] || null, list[3] || null]);
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    setLoading(true);
    try {
      const cleaned = photos.filter(Boolean);
      if (!cleaned.length) {
        const message = 'Add at least one photo before saving.';
        setToast({ visible: true, tone: 'error', title: 'No photo', message });
        showAppAlert('No photo', message);
        return;
      }
      const saved = await updateMyProfile({ photos: cleaned });
      setMyPhoto(profilePhotoUri(saved?.profile));
      setToast({
        visible: true,
        tone: 'success',
        title: 'Photos saved',
        message: 'Your face photos are on your profile.',
      });
      setTimeout(() => navigation.goBack(), 700);
    } catch (error) {
      const message = photoSaveMessage(error);
      setToast({
        visible: true,
        tone: 'error',
        title: 'Could not save photos',
        message,
      });
      showAppAlert('Could not save photos', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <PhotoUploadStep
        photos={photos}
        onChangePhotos={setPhotos}
        showProgress={false}
        continueLabel="Save photos"
        canContinue={photos.some(Boolean)}
        loading={loading}
        onBack={() => navigation.goBack()}
        onContinue={save}
      />
      <AppToast
        visible={toast.visible}
        title={toast.title}
        message={toast.message}
        tone={toast.tone || 'error'}
        duration={toast.tone === 'success' ? 2200 : 4200}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

export default PhotoUploadScreen;
