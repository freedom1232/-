import DataDescent from './DataDescent';
import ExampleFindingPreview from './ExampleFindingPreview';
import Hero from './Hero';

type HomeProps = {
  onStartSample: () => void;
  onStartPrefilled: () => void;
  onStartUpload: () => void;
};

export default function Home({ onStartSample, onStartPrefilled, onStartUpload }: HomeProps) {
  return (
    <main className="home-main" id="main-content" tabIndex={-1}>
      <Hero
        onStartPrefilled={onStartPrefilled}
        onStartUpload={onStartUpload}
      />
      <ExampleFindingPreview onStartSample={onStartSample} />
      <DataDescent />
    </main>
  );
}
