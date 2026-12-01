import { useState } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button, Modal } from './ui';
import RoleTitlePicker from './RoleTitlePicker';

// Asked once after login for leaders who haven't said what they are yet
const RoleTitlePrompt = () => {
  const { user, updateUser } = useAuth();
  const [title, setTitle] = useState('Team Leader');
  const [saving, setSaving] = useState(false);

  const save = async (value) => {
    setSaving(true);
    try {
      const r = await authApi.updateProfile({ title: value });
      updateUser(r.user);
      toast.success(`You're set up as ${r.user.title}`);
    } catch (e) {
      toast.error(e.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => save('Team Leader')}
      title={`Welcome, ${user.name.split(' ')[0]}! What's your role?`}
      description="Your team will see this next to your name. You can change it anytime in your Profile."
      footer={
        <Button onClick={() => (title.trim() ? save(title.trim()) : toast.error('Choose or type your role'))} loading={saving}>
          Continue
        </Button>
      }
    >
      <RoleTitlePicker value={title} onChange={setTitle} />
    </Modal>
  );
};

export default RoleTitlePrompt;
