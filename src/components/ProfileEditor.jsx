import { useRef, useState } from 'react';
import { Avatar, Button, Field } from './ui.jsx';
import { supabase } from '../lib/supabase.js';
import { updateProfile, errorText } from '../lib/api.js';

const MAX_BYTES = 5 * 1024 * 1024;

export default function ProfileEditor({ profile, onClose, onSaved }) {
  const [displayName, setDisplayName] = useState(profile.display_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);

  async function upload(file) {
    setError(null);

    if (!file.type.startsWith('image/')) {
      setError('Нужна картинка: JPG, PNG или WebP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Файл больше 5 МБ — сожмите или возьмите поменьше.');
      return;
    }

    setUploading(true);
    try {
      // Имя уникальное, чтобы браузер не показывал старую картинку из кэша.
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${profile.id}/${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      setAvatarUrl(data.publicUrl);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setUploading(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateProfile(profile.id, {
        display_name: displayName.trim() || profile.username,
        avatar_url: avatarUrl || null,
      });
      onSaved?.();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="stack" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 16 }}>
        <Avatar
          label={(displayName || profile.username).slice(0, 2).toUpperCase()}
          size="avatar--lg"
          src={avatarUrl || undefined}
        />
        <div className="stack" style={{ gap: 8 }}>
          <Button
            size="sm"
            type="button"
            loading={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? 'Загружаем…' : 'Сменить аватар'}
          </Button>
          {avatarUrl && (
            <Button size="sm" variant="ghost" type="button" onClick={() => setAvatarUrl('')}>
              Убрать
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <Field label="Отображаемое имя">
        <input
          className="input"
          value={displayName}
          maxLength={40}
          onChange={(e) => setDisplayName(e.target.value)}
          disabled={saving}
        />
      </Field>

      <Field label="Ник" hint="Менять нельзя — по нему работают ссылки">
        <input className="input mono" value={profile.username} disabled />
      </Field>

      {error && <p className="field__error">{error}</p>}

      <div className="row" style={{ gap: 8 }}>
        <Button variant="primary" type="submit" loading={saving}>Сохранить</Button>
        <Button variant="ghost" type="button" onClick={onClose}>Отмена</Button>
      </div>
    </form>
  );
}
