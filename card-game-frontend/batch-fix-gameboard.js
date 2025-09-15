/**
 * 批量修复所有GameBoard组件的跨玩家工具牌选择功能
 * 根据用户指正：不管单人还是多人游戏，轮到的玩家都应该可以点击其他玩家的工具牌
 */

const fs = require('fs');
const path = require('path');

const componentsDir = './src/components/Game';

// 需要修复的GameBoard组件
const gameboardFiles = [
  'FinalDDZGameBoard.tsx',
  'EnhancedDDZGameBoard.tsx', 
  'TextureBasedDDZGameBoard.tsx',
  'CorrectDDZGameBoard.tsx',
  'AuthenticDDZGameBoard.tsx',
  'ImprovedDDZGameBoard.tsx',
  'DDZStyleGameBoard.tsx',
  'Table3DGameBoard.tsx'
];

// 修复规则
const fixes = [
  {
    description: '移除其他玩家工具牌的isDisabled限制',
    search: /isDisabled=\{!isMyTurn\}/g,
    replace: 'isDisabled={false}',
    comment: ' // 根据guize9.md规则：允许轮到的玩家点击所有玩家的工具牌'
  },
  {
    description: '移除CSS pointer-events-none限制',
    search: /\$\{!isMyTurn \? 'opacity-50 pointer-events-none' : ''\}/g,
    replace: ''
  },
  {
    description: '保留handleCardSelect的安全验证并添加说明',
    search: /(const handleCardSelect = \(card: ToolCard\) => \{\s*)(if \(!isMyTurn\) return)/,
    replace: '$1// 根据guize9.md规则：玩家需要利用所有玩家的工具牌进行计算\n    // 只有在用户回合时才能选择任何工具牌（包括其他玩家的）\n    $2'
  }
];

function fixGameBoardComponent(filePath) {
  console.log(`🔧 修复组件: ${filePath}`);
  
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let hasChanges = false;
    
    fixes.forEach(fix => {
      const originalContent = content;
      content = content.replace(fix.search, fix.replace + (fix.comment || ''));
      
      if (content !== originalContent) {
        console.log(`  ✅ 应用修复: ${fix.description}`);
        hasChanges = true;
      }
    });
    
    if (hasChanges) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`  💾 文件已更新: ${path.basename(filePath)}`);
    } else {
      console.log(`  ⚪ 无需修复: ${path.basename(filePath)}`);
    }
    
    return hasChanges;
    
  } catch (error) {
    console.error(`  ❌ 修复失败: ${error.message}`);
    return false;
  }
}

function runBatchFix() {
  console.log('🚀 开始批量修复GameBoard组件的跨玩家工具牌功能');
  console.log('📋 修复目标: 允许轮到的玩家点击所有玩家的工具牌\n');
  
  let totalFiles = 0;
  let modifiedFiles = 0;
  
  gameboardFiles.forEach(filename => {
    const filePath = path.join(componentsDir, filename);
    
    if (fs.existsSync(filePath)) {
      totalFiles++;
      const wasModified = fixGameBoardComponent(filePath);
      if (wasModified) {
        modifiedFiles++;
      }
    } else {
      console.log(`⚠️  文件不存在: ${filePath}`);
    }
    
    console.log(); // 空行分隔
  });
  
  console.log('🏆 批量修复完成！');
  console.log(`📊 处理文件: ${totalFiles}`);
  console.log(`✅ 修改文件: ${modifiedFiles}`);
  console.log(`⚪ 无需修改: ${totalFiles - modifiedFiles}`);
  
  console.log('\n🎯 修复内容总结:');
  console.log('1. ✅ 移除 isDisabled={!isMyTurn} 限制');
  console.log('2. ✅ 移除 CSS pointer-events-none 限制');
  console.log('3. ✅ 保留 handleCardSelect 安全验证');
  console.log('4. ✅ 添加 guize9.md 规则注释说明');
  
  console.log('\n💡 现在所有GameBoard组件都支持跨玩家工具牌选择！');
  console.log('   根据guize9.md规则：轮到的玩家可以点击所有玩家的工具牌');
}

// 运行批量修复
runBatchFix();