"use client";

import { useState, useRef } from 'react';
import { FaTruck } from 'react-icons/fa';

interface Point {
  x: number;
  y: number;
}

interface ReferenceDimensions {
  width: number;
  height: number;
}

export function AutonomyControls() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [angle, setAngle] = useState<number | null>(null);
  const [referenceDimensions, setReferenceDimensions] = useState<ReferenceDimensions | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mainMapRef = useRef<HTMLDivElement>(null);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (points.length >= 2) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Calculate angle from center to click point
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const angle = Math.atan2(clickY - centerY, clickX - centerX);
    
    // Fixed distance from center (you can adjust this value)
    const fixedDistance = Math.min(rect.width, rect.height) * 0.3; // 30% of the smaller dimension
    
    // Calculate normalized point position
    const normalizedX = centerX + Math.cos(angle) * fixedDistance;
    const normalizedY = centerY + Math.sin(angle) * fixedDistance;

    const newPoints = [...points, { x: normalizedX, y: normalizedY }];
    setPoints(newPoints);

    if (newPoints.length === 2) {
      const angle = calculateAngleBetweenLines(
        { x: centerX, y: centerY },
        newPoints[0],
        newPoints[1]
      );
      setAngle(angle);
      setReferenceDimensions({
        width: rect.width,
        height: rect.height
      });
    }
  };

  const calculateAngleBetweenLines = (center: Point, point1: Point, point2: Point): number => {
    // Calculate angles relative to center
    const angle1 = Math.atan2(point1.y - center.y, point1.x - center.x);
    const angle2 = Math.atan2(point2.y - center.y, point2.x - center.x);
    
    // Calculate angle difference (swap angle1 and angle2)
    let angle = (angle1 - angle2) * (180 / Math.PI);
    
    // Normalize angle to be between -180 and 180
    if (angle > 180) {
      angle -= 360;
    } else if (angle < -180) {
      angle += 360;
    }
    
    return angle;
  };

  const resetPoints = () => {
    setPoints([]);
    setAngle(null);
    setReferenceDimensions(null);
  };

  const getScaledPoints = (containerRef: React.RefObject<HTMLDivElement>) => {
    if (!containerRef.current || !referenceDimensions) return points;
    
    const currentRect = containerRef.current.getBoundingClientRect();
    const currentFixedDistance = Math.min(currentRect.width, currentRect.height) * 0.3;
    const originalFixedDistance = Math.min(referenceDimensions.width, referenceDimensions.height) * 0.3;
    
    return points.map(point => {
      const originalAngle = Math.atan2(
        point.y - referenceDimensions.height / 2,
        point.x - referenceDimensions.width / 2
      );
      
      return {
        x: currentRect.width / 2 + Math.cos(originalAngle) * currentFixedDistance,
        y: currentRect.height / 2 + Math.sin(originalAngle) * currentFixedDistance
      };
    });
  };

  const renderLines = (containerRef: React.RefObject<HTMLDivElement>) => {
    if (!containerRef.current || !referenceDimensions) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const scaledPoints = getScaledPoints(containerRef);
    
    // Fixed line length (you can adjust this value)
    const fixedLength = Math.min(rect.width, rect.height) * 0.3; // 30% of the smaller dimension

    return scaledPoints.map((point, index) => (
      <div
        key={`line-${index}`}
        className="absolute h-1 bg-blue-500 transform origin-left"
        style={{
          left: centerX,
          top: centerY,
          width: fixedLength,
          transform: `rotate(${Math.atan2(point.y - centerY, point.x - centerX) * (180 / Math.PI)}deg)`,
        }}
      />
    ));
  };

  const renderAngleArc = (containerRef: React.RefObject<HTMLDivElement>) => {
    if (!containerRef.current || points.length < 2) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const radius = 80;
    const scaledPoints = getScaledPoints(containerRef);
    
    const startAngle = Math.atan2(scaledPoints[0].y - centerY, scaledPoints[0].x - centerX);
    const endAngle = Math.atan2(scaledPoints[1].y - centerY, scaledPoints[1].x - centerX);
    
    // Determine if we're going clockwise or counterclockwise
    const isClockwise = angle! > 0;
    
    return (
      <div
        className="absolute"
        style={{
          left: centerX,
          top: centerY,
          width: radius * 2,
          height: radius * 2,
          transform: `translate(-${radius}px, -${radius}px)`,
        }}
      >
        <svg width={radius * 2} height={radius * 2}>
          <path
            d={`M ${radius},${radius}
                L ${radius + radius * Math.cos(startAngle)},${radius + radius * Math.sin(startAngle)}
                A ${radius},${radius} 0 ${Math.abs(angle!) > 180 ? 1 : 0},${isClockwise ? 0 : 1}
                ${radius + radius * Math.cos(endAngle)},${radius + radius * Math.sin(endAngle)}
                Z`}
            fill="rgba(59, 130, 246, 0.2)"
            stroke="#3B82F6"
            strokeWidth="2"
          />
          {/* Add direction arrow */}
          <path
            d={`M ${radius + radius * 0.7 * Math.cos((startAngle + endAngle) / 2)},
                ${radius + radius * 0.7 * Math.sin((startAngle + endAngle) / 2)}
                l ${isClockwise ? 8 : -8},4
                l 0,-8
                z`}
            fill="#3B82F6"
            transform={`rotate(${isClockwise ? -90 : 90}, 
              ${radius + radius * 0.7 * Math.cos((startAngle + endAngle) / 2)},
              ${radius + radius * 0.7 * Math.sin((startAngle + endAngle) / 2)})`}
          />
        </svg>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Main Map */}
      <div 
        ref={mainMapRef}
        className="relative w-full h-64 bg-gray-200 rounded-lg cursor-pointer"
        onClick={() => setIsModalOpen(true)}
      >
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <FaTruck className="text-4xl text-blue-600" />
        </div>
        {/* Points on Main Map */}
        {getScaledPoints(mainMapRef).map((point, index) => (
          <div
            key={`main-point-${index}`}
            className={`absolute w-4 h-4 rounded-full transform -translate-x-1/2 -translate-y-1/2 ${
              index === 0 ? 'bg-green-500' : 'bg-red-500'
            }`}
            style={{ left: point.x, top: point.y }}
          />
        ))}
        {/* Lines on Main Map */}
        {renderLines(mainMapRef)}
        {/* Angle Display on Main Map */}
        {angle !== null && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white p-3 rounded-lg shadow-lg">
            <p className="text-lg font-semibold text-center">
              Angle: {angle.toFixed(2)}°
            </p>
          </div>
        )}
      </div>

      {/* New Action Button */}
      <button
        className={`w-full px-4 py-2 text-white rounded-lg transition-colors ${
          angle !== null 
            ? 'bg-blue-500 hover:bg-blue-600' 
            : 'bg-gray-400 cursor-not-allowed'
        }`}
        onClick={() => {
          // Add your action here
          console.log("Action button clicked");
        }}
        disabled={angle === null}
      >
        Execute Action
      </button>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-3/4 h-3/4 relative">
            <button 
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 z-50"
              onClick={() => {
                setIsModalOpen(false);
              }}
            >
              ✕
            </button>
            
            <div 
              ref={mapRef}
              className="w-full h-full bg-gray-200 rounded-lg relative"
              onClick={handleMapClick}
            >
              {/* Excavator Icon */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <FaTruck className="text-6xl text-blue-600" />
              </div>

              {/* Points */}
              {points.map((point, index) => (
                <div
                  key={index}
                  className={`absolute w-4 h-4 rounded-full transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center ${
                    index === 0 ? 'bg-green-500' : 'bg-red-500'
                  }`}
                  style={{ left: point.x, top: point.y }}
                >
                  <span className="absolute -bottom-6 text-sm font-semibold whitespace-nowrap">
                    {index === 0 ? 'Dig Line' : 'Dump Line'}
                  </span>
                </div>
              ))}

              {/* Lines from center to points */}
              {renderLines(mapRef)}

              {/* Angle Arc */}
              {renderAngleArc(mapRef)}
            </div>

            {/* Angle Display */}
            {angle !== null && (
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white p-4 rounded-lg shadow-lg">
                <p className="text-lg font-semibold text-center">
                  Angle: {angle.toFixed(2)}°
                </p>
                <button
                  className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 w-full"
                  onClick={resetPoints}
                >
                  Reset Points
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}