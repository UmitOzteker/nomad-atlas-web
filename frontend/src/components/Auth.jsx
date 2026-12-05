import { useState } from 'react';
import api from '../api';

export default function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? { username, email, password } : { username, password };
      const res = await api.post(endpoint, payload);
      // Yeni backend { token, user } döner; token yoksa sunucu eski sürümdür
      if (!res.data?.token || !res.data?.user) {
        setError('Sunucudan oturum anahtarı gelmedi. Backend güncel değil, yeniden başlatın.');
        return;
      }
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'İşlem başarısız oldu.');
    }
  };

  return (
    <div className="card" style={{ maxWidth: '420px', margin: '2rem auto' }}>
      <h2 style={{ marginBottom: '1rem' }}>
        {isRegister ? 'Yeni Hesap Oluştur' : 'Giriş Yap'}
      </h2>

      {error && (
        <div style={{ background: '#7f1d1d', padding: '0.6rem', borderRadius: '8px', marginBottom: '0.75rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Kullanıcı Adı"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        {isRegister && (
          <input
            type="email"
            placeholder="E-posta"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        )}
        <input
          type="password"
          placeholder="Şifre"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className="btn" style={{ width: '100%' }}>
          {isRegister ? 'Kayıt Ol' : 'Giriş Yap'}
        </button>
      </form>

      <button
        type="button"
        className="btn btn-outline"
        style={{ width: '100%', marginTop: '0.75rem' }}
        onClick={() => {
          setIsRegister(!isRegister);
          setError('');
        }}
      >
        {isRegister ? 'Zaten hesabın var mı? Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
      </button>
    </div>
  );
}