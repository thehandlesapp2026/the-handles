import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import PhotoUploadStep from '../../components/onboarding/PhotoUploadStep';
import AppToast from '../../components/AppToast';
import { getMyProfile, updateMyProfile } from '../../services/profileService';
import { profilePhotoUri, setMyPhoto } from '../../services/myPhoto';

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
      const saved = await updateMyProfile({ photos: cleaned });
      setMyPhoto(profilePhotoUri(saved?.profile));
      setToast({
        visible: true,
        title: 'Photos saved',
        message: 'Your face photos are on your profile.',
      });
      setTimeout(() => navigation.goBack(), 700);
    } catch (error) {
      setToast({
        visible: true,
        title: 'Could not save',
        message: error?.response?.data?.message || error?.message || 'Try again.',
      });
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
        tone="success"
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

export default PhotoUploadScreen;
