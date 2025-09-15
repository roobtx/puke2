'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { ToolCard as ToolCardType } from '@/types/game'
import { getToolCardImagePath, getDatabaseImagePath, getCardFallbackText, getCardColorClass } from '@/utils/cardImages'

interface ToolCardProps {
  card: ToolCardType
  isSelected?: boolean
  isDisabled?: boolean
  onClick?: () => void
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showTooltip?: boolean
}

export default function ToolCard({ 
  card, 
  isSelected = false, 
  isDisabled = false, 
  onClick, 
  className = '',
  size = 'md',
  showTooltip = false 
}: ToolCardProps) {
  const [imageError, setImageError] = useState(false)

  const sizeClasses = {
    sm: 'w-12 h-16',
    md: 'w-16 h-24', 
    lg: 'w-20 h-28'
  }

  const getImageSrc = () => {
    // 添加数据验证，有问题直接不显示图片
    if (!card.color) {
      console.warn('ToolCard: 缺少color信息', card)
      return null // 返回null将强制使用文字版本
    }
    
    if (!card.value && !card.is_king) {
      console.warn('ToolCard: 缺少value和is_king信息', card)
      return null // 返回null将强制使用文字版本
    }
    
    if (card.image_path) {
      // 确保image_path包含/card/前缀
      const imagePath = card.image_path.startsWith('/card/') ? card.image_path : `/card/${card.image_path}`
      return imagePath
    }
    
    return getToolCardImagePath(card.value || 2, card.color, card.is_king) || null
  }

  const handleImageError = () => {
    setImageError(true)
  }

  const cardMotion = {
    whileHover: !isDisabled ? { scale: 1.05, y: -4 } : {},
    whileTap: !isDisabled ? { scale: 0.95 } : {},
    animate: {}
  }

  return (
    <motion.div
      {...cardMotion}
      onClick={!isDisabled ? onClick : undefined}
      data-testid="tool-card"
      data-card-id={card.id}
      className={`
        relative rounded-lg border-2 shadow-md cursor-pointer transition-all duration-200 tool-card-component
        ${sizeClasses[size]}
        ${isSelected ? 'border-blue-500 ring-2 ring-blue-400' : 'border-gray-300'}
        ${isDisabled ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:shadow-lg'}
        ${getCardColorClass(card.color)}
        ${className}
      `}
      title={showTooltip ? getCardFallbackText(card.value, card.color, card.is_king) : undefined}
    >
      {!imageError && getImageSrc() ? (
        <div className="relative w-full h-full overflow-hidden rounded-md">
          <Image
            src={getImageSrc()!}
            alt={getCardFallbackText(card.value, card.color, card.is_king)}
            fill
            className="object-contain"
            onError={handleImageError}
            sizes="(max-width: 768px) 48px, (max-width: 1024px) 64px, 80px"
            unoptimized
          />
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-white to-gray-50 rounded-md">
          <div className={`text-lg font-bold ${
            card.color === 'red' ? 'text-red-500' :
            card.color === 'blue' ? 'text-blue-500' : 'text-gray-800'
          }`}>
            {card.is_king ? '👑' : card.value}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {card.color === 'red' ? '红' : card.color === 'blue' ? '蓝' : '黑'}
          </div>
        </div>
      )}
      
      {/* Selected indicator */}
      {isSelected && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
          <div className="w-2 h-2 bg-white rounded-full"></div>
        </div>
      )}
      
      {/* King crown indicator */}
      {card.is_king && !imageError && (
        <div className="absolute top-0 left-0 text-xs bg-yellow-400 text-yellow-900 px-1 rounded-br-md">
          👑
        </div>
      )}
      
    </motion.div>
  )
}