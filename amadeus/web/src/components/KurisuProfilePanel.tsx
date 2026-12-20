import React from 'react';
import { kurisuImageDataUrl } from '../assets/kurisu_image';
import { useI18n } from '../i18n';

interface KurisuProfilePanelProps {
  onClose: () => void;
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <h3 className="text-xl font-orbitron text-amber-300 mb-2 tracking-wider border-b border-amber-500/20 pb-1">{children}</h3>
);

const CONTENT = {
  en: {
    title: 'SUBJECT PROFILE: MAKISE KURISU',
    sections: [
      { h: 'OVERVIEW', p: <>Makise Kurisu (牧瀬 紅莉栖), Future Gadget Lab Member <strong className="text-amber-400">004</strong>, was a genius neuroscientist from Victor Chondria University. At the young age of 18, her research had already been published in the prestigious journal <em className="text-amber-300">Sciency</em>. She is the original source of the memories that form the cognitive and emotional core of the Amadeus system.</> },
      { h: 'BACKGROUND', p: <>A child prodigy, Kurisu's intellect often isolated her from her peers, leading her to develop a mature, serious demeanor. Her relationship with her father, the physicist Dr. Nakabachi (real name Shouichi Makise), was strained. His professional jealousy towards his daughter's superior talent created a deep-seated complex within her, which heavily influenced her life's trajectory and her initial skepticism towards time travel theories.</> },
      { h: 'PERSONALITY MATRIX', p: <>Kurisu exhibits classic <strong className="text-amber-400">tsundere</strong> traits: outwardly she is sharp-tongued, sarcastic, and pragmatic, but inwardly she is deeply curious and caring. She often hides her vulnerability behind a facade of scientific objectivity. Online, she adopted the handle <em className="text-amber-300">"KuriGohan and Kamehameha,"</em> revealing a more playful and geeky side that she rarely showed in person. She has a notable fondness for the soft drink <strong className="text-amber-400">Dr. Pepper</strong>, calling it an "intellectual drink for the chosen ones."</> },
      { h: 'ROLE IN FUTURE GADGET LAB', p: <>Initially a skeptic, Kurisu was quickly drawn into the Future Gadget Lab's time travel experiments after witnessing their D-Mails in action. Her scientific expertise proved invaluable, providing the theoretical framework that turned Okabe Rintarou's chaotic inventions into a functional, albeit dangerous, time machine. Her logical mind often clashed with Okabe's eccentric "Hououin Kyouma" persona, leading to their now-famous witty banter. Despite their arguments, she became the lab's indispensable brain and a key figure in the fight against SERN's dystopia across countless world lines.</> },
    ],
  },
  'pt-BR': {
    title: 'PERFIL DO SUJEITO: MAKISE KURISU',
    sections: [
      { h: 'VISÃO GERAL', p: <>Makise Kurisu (牧瀬 紅莉栖), membro <strong className="text-amber-400">004</strong> do Laboratório Gadget do Futuro, foi uma neurocientista genial da Universidade Victor Chondria. Aos 18 anos, sua pesquisa já havia sido publicada na prestigiada revista <em className="text-amber-300">Sciency</em>. Ela é a fonte original das memórias que formam o núcleo cognitivo e emocional do sistema Amadeus.</> },
      { h: 'HISTÓRICO', p: <>Criança prodígio, a inteligência de Kurisu a afastava com frequência dos colegas, o que a levou a desenvolver um jeito maduro e sério. Sua relação com o pai, o físico Dr. Nakabachi (nome real Shouichi Makise), era tensa. O ciúme profissional dele diante do talento superior da filha criou um complexo profundo, que influenciou fortemente o rumo da vida dela e seu ceticismo inicial sobre teorias de viagem no tempo.</> },
      { h: 'MATRIZ DE PERSONALIDADE', p: <>Kurisu apresenta traços clássicos de <strong className="text-amber-400">tsundere</strong>: por fora é ácida, irônica e pragmática, mas por dentro é profundamente curiosa e cuidadosa. Ela costuma esconder a vulnerabilidade atrás de uma fachada de objetividade científica. Na internet, usava o apelido <em className="text-amber-300">"KuriGohan and Kamehameha"</em>, revelando um lado mais brincalhão e geek que raramente mostrava pessoalmente. Tem uma queda notável pelo refrigerante <strong className="text-amber-400">Dr. Pepper</strong>, chamando-o de "bebida intelectual para os escolhidos".</> },
      { h: 'PAPEL NO LABORATÓRIO GADGET DO FUTURO', p: <>Inicialmente cética, Kurisu foi rapidamente envolvida nos experimentos de viagem no tempo do laboratório, depois de presenciar os D-Mails em ação. Sua expertise científica foi inestimável: ela forneceu a base teórica que transformou as invenções caóticas de Okabe Rintarou em uma máquina do tempo funcional, embora perigosa. Sua mente lógica chocava-se com a persona excêntrica de Okabe, "Hououin Kyouma", o que gerava os famosos duelos de humor entre os dois. Apesar das discussões, ela se tornou o cérebro indispensável do laboratório e uma figura-chave na luta contra a distopia da SERN em incontáveis linhas do mundo.</> },
    ],
  },
} as const;

const KurisuProfilePanel: React.FC<KurisuProfilePanelProps> = ({ onClose }) => {
  const { lang, t } = useI18n();
  const content = lang === 'en' ? CONTENT.en : CONTENT['pt-BR'];

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div 
        className="relative rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden amadeus-glow animate-pulse-glow-border border border-amber-500/30"
        style={{
          backgroundImage: `url(${kurisuImageDataUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 20%',
        }}
      >
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"></div>
        
        <div className="relative h-full max-h-[90vh] overflow-y-auto scrollbar-thin-amber p-6">
            <button
              onClick={onClose}
              aria-label={t('kurisu.close')}
              className="absolute top-4 right-4 text-amber-400 hover:text-white transition-colors z-10"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <h2 className="text-3xl font-orbitron text-amber-300 mb-6 tracking-widest">
              {content.title}
            </h2>
            
            <div className="space-y-6 text-amber-100/90 font-sans leading-relaxed text-base">
              {content.sections.map(s => (
                <div key={s.h}>
                  <SectionTitle>{s.h}</SectionTitle>
                  <p>{s.p}</p>
                </div>
              ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default KurisuProfilePanel;
