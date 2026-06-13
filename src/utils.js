// Helper to format bytes
export function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Pure helper to remove a path and update sizes up the tree
export function removePathAndRecalculate(node, targetPath) {
  if (node.path === targetPath) {
    return null;
  }
  if (node.is_dir && node.children) {
    let changed = false;
    const newChildren = [];
    
    for (const child of node.children) {
      const updatedChild = removePathAndRecalculate(child, targetPath);
      if (updatedChild !== null) {
        newChildren.push(updatedChild);
        if (updatedChild !== child) {
          changed = true;
        }
      } else {
        changed = true;
      }
    }
    
    if (changed) {
      const newSize = newChildren.reduce((sum, c) => sum + c.size, 0);
      return {
        ...node,
        size: newSize,
        children: newChildren.sort((a, b) => b.size - a.size)
      };
    }
  }
  return node;
}

export function prepareTree(node) {
  if (node.is_dir && node.children) {
    node.children.forEach(prepareTree);
    node.children.sort((a, b) => b.size - a.size);
    node.size = node.children.reduce((sum, c) => sum + c.size, 0);
  }
  return node;
}
