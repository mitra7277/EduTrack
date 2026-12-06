import { useEffect, useState } from 'react';
import { getBranches } from '../services/api.js';

export function useBranches() {
  const [branches, setBranches] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(true);

  useEffect(() => {
    getBranches()
      .then((res) => setBranches(res.data.branches || []))
      .catch(() => setBranches([]))
      .finally(() => setLoadingBranches(false));
  }, []);

  return { branches, loadingBranches };
}
