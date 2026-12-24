"""How a height grid is written for the site: Int16 steps of 2 m, each less the one to its west, low bytes first."""
import gzip

import numpy as np


def deltas(land):
    q = np.round(land / 2).astype("<i2")
    b = np.diff(q, axis=1, prepend=0).astype("<i2").view(np.uint8).reshape(-1, 2)
    # low bytes first, then high: the two compress far better apart
    return gzip.compress(np.concatenate([b[:, 0], b[:, 1]]).tobytes(), 9, mtime=0)
