import React from 'react';

export default function App() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center p-6 bg-[#162419] text-[#FFF4D6]">
      <section className="max-w-xl w-full chunky-panel rounded-2xl p-6 space-y-4">
        <span className="inline-block px-3 py-1 rounded-md text-xs font-bold tracking-wide bg-[#3B2616] border border-[#F5B731] text-[#FFC83D]">
          RUST + BEVY 3D (core/ + game/)
        </span>
        <h1 className="font-display text-2xl font-extrabold text-[#FFC83D]">
          Рой и Мёд — Активная разработка перенесена на Rust / Bevy
        </h1>
        <p className="text-sm text-[#CDB68A] leading-relaxed">
          Веб-версия (TypeScript/React) больше не разрабатывается и удалена из репозитория. Вся
          игровая логика, рендер, 3D-мир и UI развиваются в крейтах{' '}
          <code className="text-[#FFF4D6]">core/</code> и{' '}
          <code className="text-[#FFF4D6]">game/</code>.
        </p>
        <div className="chunky-card rounded-xl p-4 text-xs space-y-1.5 text-[#FFF4D6]">
          <div className="font-bold text-[#FFC83D]">Локальный запуск и тесты:</div>
          <div>
            <code>cargo test --workspace</code>
          </div>
          <div>
            <code>cargo run --package roymed_game</code>
          </div>
        </div>
      </section>
    </main>
  );
}
