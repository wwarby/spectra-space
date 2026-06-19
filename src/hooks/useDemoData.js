import { useState, useEffect, useRef } from "react";
import { invoke, prepareTree } from "../utils";
import demoTreeData from "../assets/demo_data.json";
import demoDuplicatesData from "../assets/demo_duplicates.json";

function loadDemoTree() {
  const now = Date.now();
  const oneMonthMs = 30 * 24 * 60 * 60 * 1000;

  function assignDates(node) {
    node.created = now - Math.floor(Math.random() * 8 * oneMonthMs);
    node.modified = node.created + Math.floor(Math.random() * (now - node.created));

    if (node.is_dir && node.children) {
      node.children.forEach(assignDates);
    }
  }

  // Deep clone to avoid mutating the original import
  const tree = JSON.parse(JSON.stringify(demoTreeData));
  tree.name = "demo-user";
  assignDates(tree);
  return tree;
}

const FAKE_DEMO_TREE = loadDemoTree();

/**
 * Resolve relative day offsets in demo duplicate data to absolute timestamps.
 * Returns a deep-cloned array of groups with `modified` (seconds since epoch) on each file.
 */
function loadDemoDuplicates() {
  const now = Math.floor(Date.now() / 1000);
  const daySeconds = 24 * 3600;

  return demoDuplicatesData.map(group => ({
    size: group.size,
    files: group.files.map(file => ({
      path: file.path,
      name: file.name,
      modified: now - file.modified_days_ago * daySeconds
    }))
  }));
}

/**
 * Hook managing demo data mode.
 * 
 * When demo mode is active, returns prepared fake scan trees and duplicate results.
 * Components never know they're working with demo data — they receive the same
 * data shape regardless of source.
 */
export default function useDemoData() {
  const [useDemoDataFlag, setUseDemoData] = useState(
    () => localStorage.getItem("spectra-space-demo-data") === "true"
  );

  const useDemoDataRef = useRef(useDemoDataFlag);
  useDemoDataRef.current = useDemoDataFlag;

  // Sync to localStorage and Tauri backend menu state
  useEffect(() => {
    localStorage.setItem("spectra-space-demo-data", useDemoDataFlag);
    invoke("update_demo_data_status", { isDemo: useDemoDataFlag }).catch(err => {
      console.error("Failed to update Demo Data status in Tauri menu:", err);
    });
  }, [useDemoDataFlag]);

  /**
   * Get a prepared demo scan tree with random dates and sorted children.
   */
  function getDemoScanTree() {
    return prepareTree(JSON.parse(JSON.stringify(FAKE_DEMO_TREE)));
  }

  /**
   * Get demo disk stats (pretend 512GB disk).
   */
  function getDemoDiskStats(treeSize) {
    return {
      available: 512000000000 - treeSize,
      total: 512000000000
    };
  }

  /**
   * Get demo duplicate groups with resolved timestamps.
   */
  function getDemoDuplicates() {
    if (typeof window !== "undefined" && window.__demoDuplicates) {
      return window.__demoDuplicates;
    }
    return loadDemoDuplicates();
  }

  return {
    useDemoData: useDemoDataFlag,
    useDemoDataRef,
    setUseDemoData,
    getDemoScanTree,
    getDemoDiskStats,
    getDemoDuplicates
  };
}
