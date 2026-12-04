import React, { useState, useEffect } from "react";
import DuplicateGroupCard from "../../molecules/DuplicateGroupCard/DuplicateGroupCard";
import styles from "../../screens/DuplicateFinderScreen/DuplicateFinderScreen.module.css";

/** Scrolling list of duplicate groups that only renders those in view. */
export default function DuplicateGroupList({
  groups,
  selectedPaths,
  onToggleFile,
  onToggleGroup,
  expandedPaths,
  onToggleExpandPath,
  onContextMenu
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(600);
  const containerRef = React.useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      setContainerHeight(containerRef.current.clientHeight);

      const observer = new ResizeObserver((entries) => {
        for (let entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [groups]);

  const handle = {
    scroll(e) {
      setScrollTop(e.currentTarget.scrollTop);
    }
  };

  // Compute group layout
  const groupHeights = groups.map(group => {
    let extraHeight = 0;
    group.files.forEach(file => {
      if (expandedPaths && expandedPaths.has(file.path)) {
        extraHeight += 32;
      }
    });
    return 56 + group.files.length * 52 + extraHeight + 2;
  });
  const groupOffsets = [];
  let currentOffset = 0;
  for (let i = 0; i < groups.length; i++) {
    groupOffsets.push(currentOffset);
    currentOffset += groupHeights[i] + 16;
  }
  const totalHeight = currentOffset > 0 ? currentOffset - 16 : 0;

  // Binary search for visible range
  let startIndex = 0;
  let endIndex = groups.length - 1;

  if (groups.length > 0) {
    let start = 0;
    let end = groups.length - 1;
    while (start <= end) {
      const mid = Math.floor((start + end) / 2);
      if (groupOffsets[mid] + groupHeights[mid] > scrollTop) {
        startIndex = mid;
        end = mid - 1;
      } else {
        start = mid + 1;
      }
    }

    start = startIndex;
    end = groups.length - 1;
    while (start <= end) {
      const mid = Math.floor((start + end) / 2);
      if (groupOffsets[mid] > scrollTop + containerHeight) {
        endIndex = mid;
        end = mid - 1;
      } else {
        start = mid + 1;
      }
    }
  }

  const overscan = 5;
  const visibleStart = Math.max(0, startIndex - overscan);
  const visibleEnd = Math.min(groups.length - 1, endIndex + overscan);

  const visibleCards = groups.slice(visibleStart, visibleEnd + 1).map((group, idx) => {
    const gIdx = visibleStart + idx;
    const top = groupOffsets[gIdx];
    const height = groupHeights[gIdx];
    const representative = group.files[0];

    return (
      <DuplicateGroupCard
        key={representative.path || gIdx}
        group={group}
        selectedPaths={selectedPaths}
        onToggleFile={onToggleFile}
        onToggleGroup={onToggleGroup}
        expandedPaths={expandedPaths}
        onToggleExpandPath={onToggleExpandPath}
        onContextMenu={onContextMenu}
        style={{
          position: "absolute",
          top,
          left: 0,
          right: 0,
          height,
          boxSizing: "border-box"
        }}
      />
    );
  });

  return (
    <div ref={containerRef} className={styles.groupsList} onScroll={handle.scroll}>
      <div style={{ height: totalHeight, position: "relative", width: "100%" }}>
        {visibleCards}
      </div>
    </div>
  );
}
