import {useState} from 'react';
import type {CSSProperties} from 'react';
import {Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import trainRates from './treasury-train-1990-2025.json';
import testRates from './treasury-test-1990-2025.json';

type Rate = {date: string; rate: number};
type Example = {date: string; previousLarge: boolean; large: boolean};

function examples(rates: Rate[]): Example[] {
  const moves = rates.slice(1).map((row, i) => ({
    date: row.date,
    large: Math.abs(Math.round((row.rate - rates[i].rate) * 100)) >= 10,
  }));
  return moves.slice(1).map((move, i) => ({...move, previousLarge: moves[i].large}));
}

function count(rows: Example[], previousLarge?: boolean) {
  const chosen = previousLarge === undefined ? rows : rows.filter(row => row.previousLarge === previousLarge);
  return {large: chosen.filter(row => row.large).length, total: chosen.length};
}

// One extra imagined yes and no keeps a chance from becoming exactly 0 or 1.
function chance(large: number, total: number) {
  return (large + 1) / (total + 2);
}

function score(rows: Example[], probability: (row: Example) => number) {
  return rows.reduce((sum, row) => {
    const p = probability(row);
    return sum + Math.log10(row.large ? p : 1 - p);
  }, 0);
}

export default function App() {
  const training = examples(trainRates);
  const test = examples(testRates);
  const trainAfterLarge = count(training, true);
  const trainAfterOther = count(training, false);
  const trainAll = count(training);
  const testAfterLarge = count(test, true);
  const testAfterOther = count(test, false);
  const pLarge = chance(trainAfterLarge.large, trainAfterLarge.total);
  const pOther = chance(trainAfterOther.large, trainAfterOther.total);
  const pBase = chance(trainAll.large, trainAll.total);
  const [tryLarge, setTryLarge] = useState(Math.round(100 * pLarge));
  const [tryOther, setTryOther] = useState(Math.round(100 * pOther));
  const tryScore = score(training, row => (row.previousLarge ? tryLarge : tryOther) / 100);
  const fittedTrainingScore = score(training, row => row.previousLarge ? pLarge : pOther);
  const twoChanceScore = score(test, row => row.previousLarge ? pLarge : pOther);
  const baselineScore = score(test, () => pBase);
  const chart = [
    {condition: 'After large', training: 100 * trainAfterLarge.large / trainAfterLarge.total,
      test: testAfterLarge.total ? 100 * testAfterLarge.large / testAfterLarge.total : 0},
    {condition: 'After other', training: 100 * trainAfterOther.large / trainAfterOther.total,
      test: 100 * testAfterOther.large / testAfterOther.total},
  ];

  return <main style={{fontFamily: 'system-ui, sans-serif', color: '#172334', background: '#f7f9fc', minHeight: '100vh', padding: '32px 20px', fontSize: 17, lineHeight: 1.55}}>
    <div style={{maxWidth: 900, margin: 'auto'}}>
      <p style={{color: '#284d81', fontWeight: 700, marginBottom: 0}}>PROBABILITY FOR AI · QUANTITATIVE FINANCE</p>
      <h1 style={{fontSize: 36, lineHeight: 1.15, marginTop: 8}}>Do large Treasury rate moves cluster?</h1>
      <p>Before seeing the rates, I was <strong>70% sure</strong> a large move would be more likely after another large move.</p>
      <p>People measuring bond interest-rate risk may care whether a large move makes another large move more likely on the next published date.</p>

      <section style={card}>
        <h2 style={heading}>What counts as a large move?</h2>
        <p>A change of at least <strong>0.10 percentage points</strong> in the U.S. 10-year Treasury rate between consecutive available observations. Weekends and holidays are skipped. The source has one dated row without a 10-year value, on October 11, 2010; we excluded it and did not fill in a rate.</p>
        <p>The data has {trainRates.length + testRates.length - 2} distinct published dates, from {trainRates[0].date} to {testRates[testRates.length - 1].date}. The earlier dates were used to fit the model; the final {test.length} predictions were locked away until the end. We excluded 2026 because an earlier small test from that year was already opened.</p>
      </section>

      <section style={card}>
        <h2 style={heading}>The probability model</h2>
        <p>Each date has a large move or it does not. The model has two <strong>parameters</strong>: the chance of a large move after a large move, and the chance after any other move. A simpler baseline has one chance for every date. We estimated these chances using only the first {training.length} eligible dates.</p>
        <p>Because large moves are rare here, each estimate adds one imagined large move and one imagined ordinary move. This keeps a chance from being exactly zero or one based on a tiny sample.</p>
      </section>

      <section style={card}>
        <h2 style={heading}>Try other model chances</h2>
        <p>These percentages are the model's predictions for a large move. They are different from my original 70% confidence that the overall pattern exists. Change them to see how well they explain the <strong>training dates only</strong>. The locked test results below stay fixed.</p>
        <label htmlFor="try-large" style={{display: 'block', fontWeight: 600}}>Chance after a large move: {tryLarge}%</label>
        <input id="try-large" type="range" min="1" max="99" step="1" value={tryLarge} onChange={event => setTryLarge(Number(event.target.value))} style={{width: '100%', marginBottom: 20}} />
        <label htmlFor="try-other" style={{display: 'block', fontWeight: 600}}>Chance after another move: {tryOther}%</label>
        <input id="try-other" type="range" min="1" max="99" step="1" value={tryOther} onChange={event => setTryOther(Number(event.target.value))} style={{width: '100%'}} />
        <p>Your training score: <strong>{tryScore.toFixed(2)}</strong>. The fitted model's training score: <strong>{fittedTrainingScore.toFixed(2)}</strong>. Score is log₁₀ likelihood; higher is better.</p>
      </section>

      <section style={card}>
        <h2 style={heading}>What happened?</h2>
        <div role="img" aria-label="Percent of large moves after a large move versus after another move, in training and locked test dates" style={{width: '100%', height: 310}}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{top: 16, right: 20, bottom: 22, left: 8}}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="condition" tick={{fontSize: 16, fill: '#334155'}} />
              <YAxis tick={{fontSize: 16, fill: '#334155'}} tickFormatter={value => `${value}%`} />
              <Tooltip contentStyle={{fontSize: 16}} formatter={(value: number | undefined) => `${(value ?? 0).toFixed(1)}%`} />
              <Legend wrapperStyle={{fontSize: 16}} />
              <Bar dataKey="training" name="Training" fill="#2764a5" />
              <Bar dataKey="test" name="Locked test" fill="#c05b1a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p>Training: {trainAfterLarge.large} large moves in {trainAfterLarge.total} dates after a large move; {trainAfterOther.large} in {trainAfterOther.total} after another move.</p>
        <p>Locked test: {testAfterLarge.large} in {testAfterLarge.total} dates after a large move; {testAfterOther.large} in {testAfterOther.total} after another move.</p>
      </section>

      <section style={card}>
        <h2 style={heading}>Did the extra parameter help?</h2>
        <p>Estimated chances from training: {(100 * pLarge).toFixed(1)}% after a large move, {(100 * pOther).toFixed(1)}% after another move, and {(100 * pBase).toFixed(1)}% for the simple baseline.</p>
        <p>On the locked test set, the two-chance model scored <strong>{twoChanceScore.toFixed(2)}</strong> and the baseline scored <strong>{baselineScore.toFixed(2)}</strong>. Score is log₁₀ likelihood; higher is better.</p>
        <p><strong>My conclusion:</strong> In the locked test, large moves happened on {(100 * testAfterLarge.large / testAfterLarge.total).toFixed(1)}% of dates after another large move, versus {(100 * testAfterOther.large / testAfterOther.total).toFixed(1)}% after other moves. That supports my original guess. I trust the pattern shown in these data, but interest rates changed a lot across these decades. I want to study when the pattern appears and see whether it holds in future years before relying on it.</p>
        <p><strong>What did not work:</strong> Our first attempt used only 2026 rates. Just five test dates followed a large move, too few to judge the pattern well. We set that attempt aside and used a fresh locked test from 1990–2025.</p>
        <p>These observations span changing interest-rate conditions and Treasury changed its yield-curve method in 2021. The test scores show which probability story predicted the later dates better, but do not establish a trading strategy.</p>
      </section>

      <p style={{fontSize: 16}}>Data: U.S. Treasury Daily Par Yield Curve Rates, <a href="https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rate-archives/par-yield-curve-rates-1990-2023.csv">1990–2023 archive</a> and <a href="https://home.treasury.gov/treasury-daily-interest-rate-xml-feed">2024–2025 XML feeds</a>. Treasury rates are derived from indicative market quotes.</p>
    </div>
  </main>;
}

const card: CSSProperties = {background: 'white', border: '1px solid #d5dfeb', borderRadius: 12, padding: '20px 24px', margin: '20px 0'};
const heading: CSSProperties = {fontSize: 24, marginTop: 0, marginBottom: 8};
