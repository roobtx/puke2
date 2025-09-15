// 卡牌图片工具函数

// 从card文件夹获取图片路径
export function getCardImagePath(imageName: string): string {
  // 移除文件扩展名，统一使用.png
  const nameWithoutExt = imageName.replace(/\.(png|jpg|jpeg)$/i, '')
  return `/${nameWithoutExt}.png`
}

// 根据工具牌属性获取图片路径
export function getToolCardImagePath(value: number, color: 'red' | 'blue' | 'black', isKing: boolean): string | null {
  // 数据验证
  if (!color || !['red', 'blue', 'black'].includes(color)) {
    console.warn('getToolCardImagePath: 无效的颜色', color)
    return null // 返回null表示不显示图片
  }
  
  const colorPrefix = { red: 'h', blue: 's', black: 'c' }
  
  if (isKing) {
    // 王牌使用j结尾的图片 (Jack) - 与数据库保持一致
    return `/card/${colorPrefix[color]}j.png`
  } else {
    // 普通牌使用数字命名 - 验证数值范围
    if (!value || value < 2 || value > 9) {
      console.warn('getToolCardImagePath: 无效的卡牌值', value)
      return null // 返回null表示不显示图片
    }
    return `/card/${colorPrefix[color]}${value}.png`
  }
}

// 根据目标牌数值获取图片路径
export function getTargetCardImagePath(value: number): string | null {
  // 数据验证
  if (!value || typeof value !== 'number') {
    console.warn('getTargetCardImagePath: 无效的数值', value)
    return null // 返回null表示不显示图片
  }
  
  // 直接使用t{value}.png格式，所有目标牌都有对应的图片
  return `/card/t${value}.png`
}

// 根据数据库图片路径获取正确路径
export function getDatabaseImagePath(imagePath: string): string {
  if (imagePath.startsWith('/')) {
    return imagePath
  }
  return `/${imagePath}`
}

// 预加载所有卡牌图片
export async function preloadCardImages(): Promise<void> {
  const imagePromises: Promise<void>[] = []
  
  // 预加载工具牌图片
  const colors: Array<'red' | 'blue' | 'black'> = ['red', 'blue', 'black']
  const values = [2, 3, 4, 5, 6, 7, 8, 9]
  
  colors.forEach(color => {
    // 王牌 - 使用新的命名格式
    const kingImage = new Image()
    kingImage.src = getToolCardImagePath(0, color, true)
    imagePromises.push(
      new Promise((resolve) => {
        kingImage.onload = () => resolve()
        kingImage.onerror = () => resolve() // 即使加载失败也继续
      })
    )
    
    // 普通牌 - 使用新的命名格式
    values.forEach(value => {
      const cardImage = new Image()
      cardImage.src = getToolCardImagePath(value, color, false)
      imagePromises.push(
        new Promise((resolve) => {
          cardImage.onload = () => resolve()
          cardImage.onerror = () => resolve()
        })
      )
    })
  })
  
  // 预加载目标牌图片
  const targetValues = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30, 32, 35, 36, 38, 39, 40, 42, 45, 48, 49, 54, 56, 58, 63, 64, 72, 81]
  targetValues.forEach(value => {
    const targetImage = new Image()
    targetImage.src = getTargetCardImagePath(value)
    imagePromises.push(
      new Promise((resolve) => {
        targetImage.onload = () => resolve()
        targetImage.onerror = () => resolve()
      })
    )
  })
  
  await Promise.all(imagePromises)
  console.log('所有卡牌图片预加载完成')
}

// 获取卡牌颜色的CSS类名
export function getCardColorClass(color: 'red' | 'blue' | 'black'): string {
  const colorMap = {
    red: 'border-red-500 bg-red-50',
    blue: 'border-blue-500 bg-blue-50', 
    black: 'border-gray-700 bg-gray-50'
  }
  return colorMap[color]
}

// 获取卡牌背景色
export function getCardBackgroundColor(color: 'red' | 'blue' | 'black'): string {
  const colorMap = {
    red: 'bg-gradient-to-br from-red-500 to-red-600',
    blue: 'bg-gradient-to-br from-blue-500 to-blue-600',
    black: 'bg-gradient-to-br from-gray-700 to-gray-800'
  }
  return colorMap[color]
}

// 检查图片是否存在
export async function checkImageExists(imagePath: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = imagePath
  })
}

// 获取卡牌的替代显示文本（当图片加载失败时使用）
export function getCardFallbackText(value: number, color: 'red' | 'blue' | 'black', isKing: boolean): string {
  if (isKing) {
    const colorText = { red: '红', blue: '蓝', black: '黑' }
    return `${colorText[color]}王`
  } else {
    const colorSymbol = { red: '♦', blue: '♠', black: '♣' }
    return `${colorSymbol[color]}${value}`
  }
}

// 获取目标牌的替代显示文本
export function getTargetCardFallbackText(value: number): string {
  return `${value}`
}