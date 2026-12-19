import React, { useState, useEffect } from 'react';
import type { UserProfile } from '../types';
import { login, register } from '../logic/authService';
import { dbService } from '../logic/dbService';
import { useI18n } from '../i18n';
import type { Lang } from '../i18n/messages';

interface AuthScreenProps {
  onLoginSuccess: (userProfile: UserProfile) => void;
  onInitializeStart?: () => void;
}

const AuthInput: React.FC<{
  label: string;
  type: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  disabled?: boolean;
}> = ({ label, type, value, onChange, placeholder, disabled }) => (
  <div className="group relative flex flex-col gap-1.5 w-full mb-6">
    <div className="flex justify-between items-center px-1">
      <label className="text-[10px] font-orbitron tracking-[0.3em] uppercase transition-colors text-amber-500/60 group-focus-within:text-amber-400">
        {label}
      </label>
    </div>
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={type === 'password' ? 'current-password' : 'email'}
        className="w-full bg-slate-950/40 border border-white/5 border-l-2 py-4 px-5 font-roboto-mono text-sm outline-none transition-all backdrop-blur-sm border-l-amber-600/50 focus:border-l-amber-500 focus:bg-amber-500/5 text-white placeholder-white/10"
      />
      <div className="absolute bottom-0 left-0 h-[1px] bg-gradient-to-r from-transparent via-current to-transparent opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 text-amber-500"></div>
    </div>
  </div>
);

const LanguageSwitch: React.FC = () => {
  const { lang, setLang, t } = useI18n();
  const options: Lang[] = ['pt-BR', 'en'];
  return (
    <div role="group" aria-label={t('lang.label')} className="flex justify-center gap-2 mt-6">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLang(option)}
          aria-pressed={lang === option}
          className={`text-[9px] tracking-[0.3em] uppercase px-3 py-1 border rounded ${
            lang === option ? 'border-amber-500/60 text-amber-300' : 'border-white/10 text-amber-500/40 hover:text-amber-400'
          }`}
        >
          {t(option === 'en' ? 'lang.en' : 'lang.pt-BR')}
        </button>
      ))}
    </div>
  );
};

const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess, onInitializeStart }) => {
  const { t } = useI18n();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    dbService.initDB();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError(t('auth.error.required'));
      return;
    }

    if (onInitializeStart) onInitializeStart();
    setIsLoading(true);

    try {
      const profile = isLoginMode
        ? await login(email.trim(), password)
        : await register(email.trim(), password);
      onLoginSuccess(profile);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t('auth.error.generic'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center p-4 bg-black relative overflow-hidden font-orbitron">
      <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.15)_0%,transparent_70%)]"></div>
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{backgroundImage: 'linear-gradient(#f59e0b 1px, transparent 1px), linear-gradient(90deg, #f59e0b 1px, transparent 1px)', backgroundSize: '100px 100px'}}></div>

      <div className="w-full max-w-[480px] relative z-10 animate-fade-in">
        <div className="flex items-center justify-center gap-4 mb-12 opacity-80">
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-amber-500/50"></div>
          <div className="text-center">
            <h1 className="text-5xl text-white tracking-[0.25em] font-bold drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">AMADEUS</h1>
            <div className="text-amber-500/40 text-[9px] uppercase tracking-[1em] mt-2 ml-[1em]">{t('auth.subtitle')}</div>
          </div>
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-amber-500/50"></div>
        </div>

        <div className="glass-panel border-amber-500/20 rounded-3xl p-10 shadow-[0_0_100px_rgba(0,0,0,0.5)] backdrop-blur-2xl relative overflow-hidden">
          <form onSubmit={handleSubmit} className="relative z-10">
            <AuthInput label={t('auth.label.email')} type="email" value={email} onChange={setEmail} placeholder={t('auth.placeholder.email')} disabled={isLoading} />
            <AuthInput label={t('auth.label.password')} type="password" value={password} onChange={setPassword} placeholder={t('auth.placeholder.password')} disabled={isLoading} />

            {error && (
              <div role="alert" className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-6 flex items-center gap-3 animate-shake">
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></div>
                <p className="text-red-500 text-[10px] uppercase font-bold tracking-widest leading-tight">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full h-16 border border-amber-500/30 rounded-xl overflow-hidden transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="absolute inset-0 bg-amber-500/5 group-hover:bg-amber-500/10 transition-colors"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                {isLoading ? (
                  <div className="flex items-center gap-3">
                    <svg className="animate-spin h-5 w-5 text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    <span className="text-amber-500 text-xs tracking-[0.5em] uppercase font-bold">{t('auth.loading')}</span>
                  </div>
                ) : (
                  <span className="text-white text-sm tracking-[0.8em] uppercase font-bold ml-[0.8em] group-hover:text-amber-300 transition-colors">
                    {isLoginMode ? t('auth.submit.login') : t('auth.submit.register')}
                  </span>
                )}
              </div>
            </button>
          </form>

          <button
            type="button"
            onClick={() => setIsLoginMode(!isLoginMode)}
            className="w-full mt-8 py-2 text-[9px] text-amber-500/40 uppercase tracking-[0.4em] hover:text-amber-400 transition-all font-bold border-t border-white/5 pt-6"
          >
            {isLoginMode ? t('auth.switch.toRegister') : t('auth.switch.toLogin')}
          </button>

          <LanguageSwitch />
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;
