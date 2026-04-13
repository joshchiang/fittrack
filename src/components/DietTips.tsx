import { Utensils, CheckCircle2, AlertCircle, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DIET_PRINCIPLES, EXPECTED_RESULTS } from '@/constants';

export default function DietTips() {
  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">飲食與預期</h2>
        <p className="text-gray-500">三分練，七分吃</p>
      </header>

      <section className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">核心飲食原則</h3>
        <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:grid-cols-3">
          {DIET_PRINCIPLES.map((principle, i) => (
            <Card key={i} className="border-none shadow-sm">
              <CardContent className="p-4 flex gap-4">
                <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <Utensils className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">{principle.title}</h4>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">{principle.content}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">預期成果 (照做)</h3>
        <Card className="border-none shadow-sm bg-black text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="space-y-6">
              {EXPECTED_RESULTS.map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </div>
                    <span className="font-medium">{item.period}</span>
                  </div>
                  <div className="flex items-center gap-2 text-green-400 font-bold">
                    <TrendingDown className="w-4 h-4" />
                    {item.result}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">常見錯誤</h3>
        <div className="bg-red-50 border border-red-100 rounded-2xl p-4 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-900">
              <span className="font-bold">只做有氧：</span>會瘦但不好看，肌肉量不足。
            </div>
          </div>
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-900">
              <span className="font-bold">動作太輕鬆：</span>沒有達到力竭，效果有限。
            </div>
          </div>
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-900">
              <span className="font-bold">缺乏變化：</span>身體適應後會進入停滯期。
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
