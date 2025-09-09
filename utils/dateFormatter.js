export function formatDate(dateString) {
  const date = new Date(dateString);
  
  // Get day of week, month, day, hours, minutes
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = days[date.getDay()];
  
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const dayOfMonth = date.getDate();
  
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  
  const timeStr = `${hours}:${minutes}`;
  
  return `${dayOfWeek} ${timeStr} ${month} ${dayOfMonth}`;
}