import React, { useState } from 'react';

const PasswordGenerator = ({ onPasswordGenerated }) => {
  const [length, setLength] = useState(12);
  const [includeUppercase, setIncludeUppercase] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [generatedPassword, setGeneratedPassword] = useState('');

  const generatePassword = () => {
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()_+-=[]{}\'|:<>?,./';

    let allChars = lower;
    if (includeUppercase) allChars += upper;
    if (includeNumbers) allChars += numbers;
    if (includeSymbols) allChars += symbols;

    let newPassword = '';
    for (let i = 0; i < length; i++) {
      newPassword += allChars.charAt(Math.floor(Math.random() * allChars.length));
    }
    setGeneratedPassword(newPassword);
    onPasswordGenerated(newPassword);
  };

  return (
    <div className="p-4 border rounded-lg shadow-sm mb-8">
      <h3 className="text-xl font-bold mb-4">Password Generator</h3>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <label>Length:</label>
          <input type="number" value={length} onChange={(e) => setLength(e.target.value)} className="w-20 p-2 border rounded" />
        </div>
        <div className="flex items-center gap-4">
          <input type="checkbox" checked={includeUppercase} onChange={() => setIncludeUppercase(!includeUppercase)} />
          <label>Include Uppercase</label>
        </div>
        <div className="flex items-center gap-4">
          <input type="checkbox" checked={includeNumbers} onChange={() => setIncludeNumbers(!includeNumbers)} />
          <label>Include Numbers</label>
        </div>
        <div className="flex items-center gap-4">
          <input type="checkbox" checked={includeSymbols} onChange={() => setIncludeSymbols(!includeSymbols)} />
          <label>Include Symbols</label>
        </div>
        <button onClick={generatePassword} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded self-start">Generate</button>
      </div>
    </div>
  );
};

export default PasswordGenerator;
