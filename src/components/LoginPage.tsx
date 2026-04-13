import { useState } from 'react';
import type React from 'react';
import { motion } from 'motion/react';
import { Dumbbell, Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { login, register } from '@/lib/api';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(username, email, password, name || undefined);
        setSuccess('註冊成功！請登入。');
        setIsRegister(false);
        setPassword('');
      } else {
        await login(username, password);
        onLoginSuccess();
      }
    } catch (err: any) {
      setError(err.message || '操作失敗');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm md:max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Dumbbell className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">FitTrack</h1>
          <p className="text-gray-500 text-sm mt-1">週期性徒手減脂訓練</p>
        </div>

        <Card className="border-none shadow-lg">
          <CardHeader className="text-center">
            <CardTitle>{isRegister ? '建立帳號' : '登入'}</CardTitle>
            <CardDescription>
              {isRegister ? '填寫以下資訊開始你的訓練旅程' : '歡迎回來，繼續你的訓練'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1 block">
                  使用者名稱
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black/20"
                  placeholder="輸入使用者名稱"
                />
              </div>

              {isRegister && (
                <>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1 block">
                      電子信箱
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black/20"
                      placeholder="輸入電子信箱"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1 block">
                      顯示名稱（選填）
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black/20"
                      placeholder="輸入顯示名稱"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1 block">
                  密碼
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full px-3 py-2 pr-10 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black/20"
                    placeholder="輸入密碼"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>
              )}
              {success && (
                <div className="text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg">{success}</div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-black text-white py-5 rounded-xl font-bold"
              >
                {loading ? '處理中...' : isRegister ? (
                  <><UserPlus className="w-4 h-4 mr-2" /> 註冊</>
                ) : (
                  <><LogIn className="w-4 h-4 mr-2" /> 登入</>
                )}
              </Button>
            </form>

            <div className="mt-4 text-center">
              <button
                onClick={() => { setIsRegister(!isRegister); setError(''); setSuccess(''); }}
                className="text-sm text-gray-500 hover:text-black transition-colors"
              >
                {isRegister ? '已有帳號？登入' : '沒有帳號？註冊'}
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
